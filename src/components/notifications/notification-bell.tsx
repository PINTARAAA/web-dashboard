import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { BellIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { unreadCountQuery } from "@/lib/notifications"

export function NotificationBell() {
  const query = useQuery(unreadCountQuery)
  const unreadCount = query.data?.unreadCount ?? 0

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={
        unreadCount > 0
          ? `Notifikasi, ${unreadCount} belum dibaca`
          : "Notifikasi"
      }
      title="Notifikasi"
      className="relative shrink-0"
      render={<Link to="/dashboard/notifications" />}
    >
      <BellIcon />
      {unreadCount > 0 ? (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </Button>
  )
}
