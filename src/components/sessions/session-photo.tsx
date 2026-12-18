import { useEffect, useMemo, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { sessionPhotoQuery } from "@/lib/sessions"

export function SessionPhoto({ sessionId }: { sessionId: string }) {
  const query = useQuery(sessionPhotoQuery(sessionId))
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const revokeTimers = useRef(new Map<string, number>())

  const url = useMemo(
    () => (query.data ? URL.createObjectURL(query.data) : null),
    [query.data]
  )

  useEffect(() => {
    if (!url) {
      return undefined
    }

    const timers = revokeTimers.current
    const pending = timers.get(url)
    if (pending !== undefined) {
      window.clearTimeout(pending)
      timers.delete(url)
    }

    return () => {
      const timer = window.setTimeout(() => {
        URL.revokeObjectURL(url)
        timers.delete(url)
      }, 0)
      timers.set(url, timer)
    }
  }, [url])

  if (query.isLoading) {
    return <Skeleton className="h-48 w-full" />
  }

  if (query.isError || !url) {
    return (
      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
        {query.isError
          ? getErrorMessage(query.error)
          : "Foto dokumentasi tidak tersedia."}
      </p>
    )
  }

  if (failedUrl === url) {
    return (
      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
        Foto dokumentasi gagal dimuat.
      </p>
    )
  }

  return (
    <img
      src={url}
      alt="Foto dokumentasi sesi les"
      onError={() => setFailedUrl(url)}
      className="max-h-96 w-full rounded-lg border object-contain"
    />
  )
}
