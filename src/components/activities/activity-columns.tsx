import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import {
  activityActionLabels,
  actorRoleLabels,
  type ActivityLog,
} from "@/lib/lesson-requests"
import { formatDateTime } from "@/lib/utils"

export function createActivityColumns(): ColumnDef<ActivityLog>[] {
  return [
    {
      accessorKey: "createdAt",
      header: "Waktu",
      meta: { title: "Waktu" },
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actor",
      accessorFn: (row) => row.actor?.name ?? "Sistem",
      header: "Pelaku",
      meta: { title: "Pelaku" },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {row.original.actor?.name ?? "Sistem"}
          </span>
          <span className="text-xs text-muted-foreground">
            {actorRoleLabels[row.original.actorRole]}
          </span>
        </div>
      ),
    },
    {
      id: "summary",
      accessorFn: (row) => row.summary,
      header: "Aktivitas",
      meta: { title: "Aktivitas" },
      cell: ({ row }) => (
        <div className="flex max-w-md flex-col gap-0.5 whitespace-normal">
          <span className="font-medium">{row.original.summary}</span>
          <span className="text-xs text-muted-foreground">
            {activityActionLabels[
              row.original.action as keyof typeof activityActionLabels
            ] ?? row.original.action}
          </span>
          {row.original.note ? (
            <span className="mt-1 text-xs text-muted-foreground">
              Catatan: {row.original.note}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      id: "request",
      accessorFn: (row) => row.requestId ?? "",
      header: "Permohonan",
      meta: { title: "Permohonan" },
      cell: ({ row }) =>
        row.original.requestId ? (
          <Link
            to="/dashboard/lesson-requests/$requestId"
            params={{ requestId: row.original.requestId }}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Lihat permohonan
          </Link>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
  ]
}
