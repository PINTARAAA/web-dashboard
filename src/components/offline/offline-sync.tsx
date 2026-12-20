import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { useOnlineStatus } from "@/hooks/use-online-status"
import { refreshSession } from "@/lib/api"
import { getAccessToken } from "@/lib/http"
import { prefetchWarmCache } from "@/lib/offline/prefetch"
import { purgeExpiredQueries } from "@/lib/offline/policy"
import { sessionQuery, type Session } from "@/lib/queries"

export function OfflineSync() {
  const queryClient = useQueryClient()
  const online = useOnlineStatus()
  const previousOnlineRef = useRef(online)

  useEffect(() => {
    const wasOnline = previousOnlineRef.current
    previousOnlineRef.current = online

    if (online) {
      purgeExpiredQueries(queryClient)
      if (!wasOnline) {
        toast.success("Koneksi kembali. Memperbarui data...")
        void queryClient.invalidateQueries({
          predicate: (query) => query.queryKey[0] !== "auth",
        })
        if (!getAccessToken()) {
          void refreshSession().catch(() => undefined)
        }
      }
    } else if (wasOnline) {
      toast.warning("Anda sekarang offline. Menampilkan data tersimpan.")
    }
  }, [online, queryClient])

  useEffect(() => {
    if (!online) {
      return
    }
    let lastUserId: string | null = null
    let timer: number | undefined

    const schedulePrefetch = () => {
      if (!navigator.onLine) {
        return
      }
      const user = queryClient.getQueryData<Session>(
        sessionQuery.queryKey
      )?.user
      if (!user) {
        lastUserId = null
        return
      }
      if (lastUserId === user.id) {
        return
      }
      lastUserId = user.id
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        void prefetchWarmCache(queryClient)
      }, 1200)
    }

    schedulePrefetch()
    const unsubscribe = queryClient.getQueryCache().subscribe(schedulePrefetch)

    return () => {
      unsubscribe()
      window.clearTimeout(timer)
    }
  }, [online, queryClient])

  return null
}
