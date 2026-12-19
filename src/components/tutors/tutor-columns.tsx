import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { EyeIcon, MoreHorizontalIcon } from "lucide-react"

import { UserAvatar } from "@/components/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { tutorStatusLabels, type TutorSummary } from "@/lib/tutors"

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

export function createTutorColumns({
  onView,
}: {
  onView: (tutor: TutorSummary) => void
}): ColumnDef<TutorSummary>[] {
  return [
    {
      accessorKey: "name",
      header: "Nama",
      meta: { title: "Nama", sortable: true },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={row.original.name}
            avatarUrl={row.original.avatarUrl}
          />
          <Link
            to="/dashboard/tutors/$tutorId"
            params={{ tutorId: row.original.userId }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.name}
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      meta: { title: "Email", sortable: true },
      cell: ({ row }) =>
        row.original.email ? (
          <span>{row.original.email}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      accessorKey: "phone",
      header: "Nomor Telepon",
      meta: { title: "Nomor Telepon", sortable: true },
      cell: ({ row }) =>
        row.original.phone ? (
          <span className="tabular-nums">{row.original.phone}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      accessorKey: "lastEducation",
      header: "Pendidikan Terakhir",
      meta: { title: "Pendidikan Terakhir" },
      cell: ({ row }) =>
        row.original.lastEducation ? (
          <span className="max-w-56 whitespace-normal">
            {row.original.lastEducation}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status", sortable: true },
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "ACTIVE" ? "secondary" : "destructive"
          }
        >
          {tutorStatusLabels[row.original.status]}
        </Badge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Dibuat",
      meta: { title: "Dibuat", sortable: true },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {dateFormatter.format(new Date(row.original.createdAt))}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const tutor = row.original
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk ${tutor.name}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onView(tutor)}>
                  <EyeIcon />
                  Kelola profil
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]
}
