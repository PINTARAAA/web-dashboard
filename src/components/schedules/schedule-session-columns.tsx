import type { ColumnDef } from "@tanstack/react-table"
import { EyeIcon } from "lucide-react"

import { SessionStatusBadge } from "@/components/sessions/session-status-badge"
import { Button } from "@/components/ui/button"
import type { LessonSession } from "@/lib/sessions"

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

function formatDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export function createScheduleSessionColumns({
  onView,
}: {
  onView: (session: LessonSession) => void
}): ColumnDef<LessonSession>[] {
  return [
    {
      accessorKey: "sessionDate",
      header: "Tanggal",
      meta: { title: "Tanggal" },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {formatDateOnly(row.original.sessionDate)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.startTime}
            {row.original.endTime ? `–${row.original.endTime}` : ""}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status" },
      cell: ({ row }) => <SessionStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "subjects",
      header: "Mata Pelajaran",
      meta: { title: "Mata Pelajaran" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.subjects.length > 0
            ? row.original.subjects.map((subject) => subject.name).join(", ")
            : "-"}
        </span>
      ),
    },
    {
      accessorKey: "material",
      header: "Materi",
      meta: { title: "Materi" },
      cell: ({ row }) => (
        <span className="line-clamp-2 max-w-64 whitespace-normal text-muted-foreground">
          {row.original.material ?? "-"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Lihat detail sesi ${formatDateOnly(row.original.sessionDate)}`}
            onClick={() => onView(row.original)}
          >
            <EyeIcon />
          </Button>
        </div>
      ),
    },
  ]
}
