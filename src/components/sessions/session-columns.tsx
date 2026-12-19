import { IdentityCell } from "@/components/identity-cell"
import { UserAvatar } from "@/components/user-avatar"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { EyeIcon } from "lucide-react"

import { SessionStatusBadge } from "@/components/sessions/session-status-badge"
import { Button } from "@/components/ui/button"
import type { UserRole } from "@/lib/api"
import { formatRupiah } from "@/lib/currency"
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

function formatFee(value: number | null) {
  return value === null ? (
    <span className="text-muted-foreground">-</span>
  ) : (
    <span className="tabular-nums">{formatRupiah(value)}</span>
  )
}

interface SessionColumnActions {
  role: UserRole
  onView: (session: LessonSession) => void
}

export function createSessionColumns({
  role,
  onView,
}: SessionColumnActions): ColumnDef<LessonSession>[] {
  const columns: ColumnDef<LessonSession>[] = [
    {
      accessorKey: "sessionDate",
      header: "Jadwal",
      meta: { title: "Jadwal", sortable: true, sortKey: "sessionDate" },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {formatDateOnly(row.original.sessionDate)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.startTime}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "studentName",
      header: "Siswa",
      meta: { title: "Siswa", sortable: true, sortKey: "studentName" },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={row.original.studentName}
            avatarUrl={row.original.studentAvatarUrl}
          />
          <Link
            to="/dashboard/sessions/$sessionId"
            params={{ sessionId: row.original.id }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.studentName}
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "tutorName",
      header: "Tutor",
      meta: { title: "Tutor", sortable: true, sortKey: "tutorName" },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.tutorName}
          avatarUrl={row.original.tutorAvatarUrl}
        />
      ),
    },
    {
      accessorKey: "subjects",
      header: "Mata Pelajaran",
      meta: { title: "Mata Pelajaran" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.subjects.map((subject) => subject.name).join(", ")}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status", sortable: true, sortKey: "status" },
      cell: ({ row }) => <SessionStatusBadge status={row.original.status} />,
    },
  ]

  if (role === "ADMIN" || role === "PARENT") {
    columns.push({
      accessorKey: "pricePerSession",
      header: "Tagihan",
      meta: { title: "Tagihan", sortable: true, sortKey: "pricePerSession" },
      cell: ({ row }) => formatFee(row.original.pricePerSession),
    })
  }

  if (role === "ADMIN" || role === "TUTOR") {
    columns.push({
      accessorKey: "tutorFee",
      header: "Honor",
      meta: { title: "Honor", sortable: true, sortKey: "tutorFee" },
      cell: ({ row }) => formatFee(row.original.tutorFee),
    })
  }

  columns.push({
    id: "actions",
    header: "Aksi",
    meta: { headerClassName: "text-right", className: "text-right" },
    cell: ({ row }) => (
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Lihat detail sesi ${row.original.studentName}`}
          onClick={() => onView(row.original)}
        >
          <EyeIcon />
        </Button>
      </div>
    ),
  })

  return columns
}
