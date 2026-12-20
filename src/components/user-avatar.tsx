import { useEffect, useMemo, useRef } from "react"
import { useQuery } from "@tanstack/react-query"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { fetchUserAvatar } from "@/lib/api"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  )
}

export function UserAvatar({
  name,
  avatarUrl,
  previewUrl,
  size = "default",
  className,
}: {
  name: string
  avatarUrl?: string | null
  previewUrl?: string | null
  size?: "default" | "sm" | "lg"
  className?: string
}) {
  const query = useQuery({
    queryKey: ["avatar", avatarUrl],
    queryFn: offlineAwareQueryFn(() => fetchUserAvatar(avatarUrl as string)),
    enabled: Boolean(avatarUrl),
    staleTime: 5 * 60_000,
    gcTime: 5 * 60_000,
  })
  const revokeTimers = useRef(new Map<string, number>())

  const fetchedUrl = useMemo(
    () => (query.data ? URL.createObjectURL(query.data) : null),
    [query.data]
  )

  useEffect(() => {
    if (!fetchedUrl) {
      return undefined
    }

    const timers = revokeTimers.current
    const pending = timers.get(fetchedUrl)
    if (pending !== undefined) {
      window.clearTimeout(pending)
      timers.delete(fetchedUrl)
    }

    return () => {
      const timer = window.setTimeout(() => {
        URL.revokeObjectURL(fetchedUrl)
        timers.delete(fetchedUrl)
      }, 0)
      timers.set(fetchedUrl, timer)
    }
  }, [fetchedUrl])

  const src = previewUrl ?? fetchedUrl

  return (
    <Avatar size={size} className={className}>
      {src ? <AvatarImage src={src} alt={name} /> : null}
      <AvatarFallback>{getInitials(name)}</AvatarFallback>
    </Avatar>
  )
}
