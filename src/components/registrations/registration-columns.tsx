import { IdentityCell } from "@/components/identity-cell"
import { UserAvatar } from "@/components/user-avatar"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import {
  CheckIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react"

import { RegistrationStatusBadge } from "@/components/registrations/registration-status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UserRole } from "@/lib/api"
import type { RegistrationSummary } from "@/lib/registrations"
import { formatDateTime } from "@/lib/utils"

type RegistrationColumnActions = {
  role: UserRole
  onView: (registration: RegistrationSummary) => void
  onEdit: (registration: RegistrationSummary) => void
  onVerify: (registration: RegistrationSummary) => void
  onReject: (registration: RegistrationSummary) => void
  onResubmit: (registration: RegistrationSummary) => void
}

export function createRegistrationColumns({
  role,
  onView,
  onEdit,
  onVerify,
  onReject,
  onResubmit,
}: RegistrationColumnActions): ColumnDef<RegistrationSummary>[] {
  const isAdmin = role === "ADMIN"

  const columns: ColumnDef<RegistrationSummary>[] = [
    {
      accessorKey: "studentName",
      header: "Siswa",
      meta: { title: "Siswa" },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={row.original.studentName}
            avatarUrl={row.original.studentAvatarUrl}
          />
          <Link
            to="/dashboard/registrations/$registrationId"
            params={{ registrationId: row.original.id }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.studentName}
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "gradeName",
      header: "Jenjang / Kelas",
      meta: { title: "Jenjang / Kelas" },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.gradeName}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.levelName} ({row.original.levelCode})
          </span>
        </div>
      ),
    },
    {
      accessorKey: "sessionsPerWeek",
      header: "Frekuensi",
      meta: { title: "Frekuensi" },
      cell: ({ row }) => (
        <span>{row.original.sessionsPerWeek} sesi/minggu</span>
      ),
    },
    {
      accessorKey: "workflowStatus",
      header: "Status",
      meta: { title: "Status" },
      cell: ({ row }) => (
        <RegistrationStatusBadge status={row.original.workflowStatus} />
      ),
    },
  ]

  if (isAdmin) {
    columns.push({
      accessorKey: "parentName",
      header: "Wali Murid",
      meta: { title: "Wali Murid" },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.parentName}
          avatarUrl={row.original.parentAvatarUrl}
        />
      ),
    })
  }

  columns.push(
    {
      accessorKey: "submittedAt",
      header: "Dikirim",
      meta: {
        title: "Dikirim",
        sortable: true,
        sortKey: "submittedAt",
      },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatDateTime(row.original.submittedAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const registration = row.original
        const canEdit =
          isAdmin ||
          registration.status === "PENDING" ||
          registration.status === "REJECTED"
        const canVerify = isAdmin && registration.status === "PENDING"
        const canResubmit = registration.status === "REJECTED"

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk ${registration.studentName}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onView(registration)}>
                  <EyeIcon />
                  Lihat detail
                </DropdownMenuItem>
                {canEdit ? (
                  <DropdownMenuItem onClick={() => onEdit(registration)}>
                    <PencilIcon />
                    Edit
                  </DropdownMenuItem>
                ) : null}
                {canVerify ? (
                  <>
                    <DropdownMenuItem onClick={() => onVerify(registration)}>
                      <CheckIcon />
                      Verifikasi
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onReject(registration)}
                    >
                      <XIcon />
                      Tolak
                    </DropdownMenuItem>
                  </>
                ) : null}
                {canResubmit ? (
                  <DropdownMenuItem onClick={() => onResubmit(registration)}>
                    <RotateCcwIcon />
                    Ajukan ulang
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    }
  )

  return columns
}
