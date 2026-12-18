import { useIsFetching, useQueryClient } from "@tanstack/react-query"
import { RefreshCwIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { DashboardRole, DashboardSummary } from "@/lib/dashboard"

const roleLabels: Record<DashboardRole, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  PARENT: "Wali Murid",
}

function formatDate(dateOnly: string): string {
  const date = new Date(`${dateOnly}T00:00:00`)
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}

function formatTime(dateTime: string): string {
  const date = new Date(dateTime)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date)
}

export function DashboardGreeting({
  name,
  summary,
}: {
  name: string
  summary: DashboardSummary
}) {
  const queryClient = useQueryClient()
  const isFetching = useIsFetching({ queryKey: ["dashboard", "summary"] }) > 0

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Halo, {name}
          </h1>
          <Badge variant="secondary">{roleLabels[summary.role]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {formatDate(summary.today)} · Ringkasan aktivitas Anda hari ini.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">
          Sinkron {formatTime(summary.generatedAt)} WIB
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void queryClient.invalidateQueries({
              queryKey: ["dashboard", "summary"],
            })
          }
          disabled={isFetching}
        >
          <RefreshCwIcon className={isFetching ? "animate-spin" : undefined} />
          Muat ulang
        </Button>
      </div>
    </div>
  )
}
