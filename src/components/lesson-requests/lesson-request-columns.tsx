import { IdentityCell } from "@/components/identity-cell"
import { UserAvatar } from "@/components/user-avatar"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { EyeIcon } from "lucide-react"

import { LessonRequestStatusBadge } from "@/components/lesson-requests/lesson-request-status-badge"
import { LessonRequestTypeBadge } from "@/components/lesson-requests/lesson-request-type-badge"
import { Button } from "@/components/ui/button"
import type { UserRole } from "@/lib/api"
import {
  formatRequestSummary,
  getUserRoleLabel,
  type LessonRequestSummary,
} from "@/lib/lesson-requests"
import { formatDateTime } from "@/lib/utils"

interface LessonRequestColumnActions {
  role: UserRole
  onView: (item: LessonRequestSummary) => void
}

export function createLessonRequestColumns({
  role,
  onView,
}: LessonRequestColumnActions): ColumnDef<LessonRequestSummary>[] {
  const columns: ColumnDef<LessonRequestSummary>[] = [
    {
      accessorKey: "type",
      header: "Jenis",
      meta: { title: "Jenis", sortable: true },
      cell: ({ row }) => (
        <LessonRequestTypeBadge type={row.original.type} role={role} />
      ),
    },
    {
      id: "student",
      accessorFn: (row) => row.student.name,
      header: "Siswa",
      meta: { title: "Siswa" },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={row.original.student.name}
            avatarUrl={row.original.student.avatarUrl}
          />
          <Link
            to="/dashboard/lesson-requests/$requestId"
            params={{ requestId: row.original.id }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.student.name}
          </Link>
        </div>
      ),
    },
    {
      id: "summary",
      accessorFn: (row) => formatRequestSummary(row),
      header: "Ringkasan",
      meta: { title: "Ringkasan" },
      cell: ({ row }) => (
        <span className="line-clamp-2 max-w-80 text-sm whitespace-normal text-muted-foreground">
          {formatRequestSummary(row.original)}
        </span>
      ),
    },
    {
      id: "requester",
      accessorFn: (row) => row.requester.name,
      header: "Pengaju",
      meta: { title: "Pengaju" },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.requester.name}
          avatarUrl={row.original.requester.avatarUrl}
          subtitle={getUserRoleLabel(row.original.requester.role)}
        />
      ),
    },
  ]

  if (role !== "TUTOR") {
    columns.push({
      id: "tutor",
      accessorFn: (row) => row.tutor.name,
      header: "Tutor",
      meta: { title: "Tutor" },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.tutor.name}
          avatarUrl={row.original.tutor.avatarUrl}
        />
      ),
    })
  }

  columns.push(
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status", sortable: true },
      cell: ({ row }) => (
        <LessonRequestStatusBadge status={row.original.status} />
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Dibuat",
      meta: { title: "Dibuat", sortable: true },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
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
            aria-label={`Lihat detail permohonan ${row.original.student.name}`}
            onClick={() => onView(row.original)}
          >
            <EyeIcon />
          </Button>
        </div>
      ),
    }
  )

  return columns
}
