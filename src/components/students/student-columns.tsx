import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import {
  ClipboardPlusIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
} from "lucide-react"

import { IdentityCell } from "@/components/identity-cell"
import { UserAvatar } from "@/components/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UserRole } from "@/lib/api"
import {
  registrationStatusLabels,
  type RegistrationStatus,
} from "@/lib/registrations"
import type { StudentSummary } from "@/lib/students"
import { formatDateTime } from "@/lib/utils"

type StudentColumnActions = {
  role: UserRole
  onView: (student: StudentSummary) => void
  onEdit: (student: StudentSummary) => void
  onRegister: (student: StudentSummary) => void
}

export function createStudentColumns({
  role,
  onView,
  onEdit,
  onRegister,
}: StudentColumnActions): ColumnDef<StudentSummary>[] {
  const isAdmin = role === "ADMIN"

  const columns: ColumnDef<StudentSummary>[] = [
    {
      accessorKey: "name",
      header: "Nama Siswa",
      meta: { title: "Nama Siswa", sortable: true, sortKey: "name" },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={row.original.name}
            avatarUrl={row.original.avatarUrl}
          />
          <Link
            to="/dashboard/students/$studentId"
            params={{ studentId: row.original.id }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.name}
          </Link>
        </div>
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
          nameClassName="text-muted-foreground"
        />
      ),
    })
  }

  columns.push(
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
      accessorKey: "schoolName",
      header: "Sekolah",
      meta: { title: "Sekolah" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.schoolName}
        </span>
      ),
    },
    {
      id: "latestRegistration",
      header: "Pendaftaran Terakhir",
      meta: { title: "Pendaftaran Terakhir" },
      cell: ({ row }) => {
        const latest = row.original.latestRegistration
        if (!latest) {
          return (
            <span className="text-xs text-muted-foreground">Belum ada</span>
          )
        }
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge
              variant={
                latest.status === "VERIFIED"
                  ? "default"
                  : latest.status === "REJECTED"
                    ? "destructive"
                    : "secondary"
              }
            >
              {registrationStatusLabels[latest.status as RegistrationStatus]}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatDateTime(latest.submittedAt)}
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: "createdAt",
      header: "Dibuat",
      meta: {
        title: "Dibuat",
        sortable: true,
        sortKey: "createdAt",
      },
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
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Aksi untuk ${row.original.name}`}
                />
              }
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-auto whitespace-nowrap"
            >
              <DropdownMenuItem onClick={() => onView(row.original)}>
                <EyeIcon />
                Lihat detail
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(row.original)}>
                <PencilIcon />
                Edit profil
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onRegister(row.original)}>
                <ClipboardPlusIcon />
                Daftarkan Les
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    }
  )

  return columns
}
