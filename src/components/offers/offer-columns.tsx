import { IdentityCell } from "@/components/identity-cell"
import { UserAvatar } from "@/components/user-avatar"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { EyeIcon } from "lucide-react"

import { OfferStatusBadge } from "@/components/offers/offer-status-badge"
import { Button } from "@/components/ui/button"
import type { UserRole } from "@/lib/api"
import type { OfferSummary } from "@/lib/offers"
import { formatDateTime } from "@/lib/utils"

interface OfferColumnActions {
  role: UserRole
  onView: (offer: OfferSummary) => void
}

export function createOfferColumns({
  role,
  onView,
}: OfferColumnActions): ColumnDef<OfferSummary>[] {
  const columns: ColumnDef<OfferSummary>[] = [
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
            to="/dashboard/offers/$offerId"
            params={{ offerId: row.original.id }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.studentName}
          </Link>
        </div>
      ),
    },
  ]

  if (role === "ADMIN") {
    columns.push({
      accessorKey: "tutorName",
      header: "Tutor",
      meta: { title: "Tutor" },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.tutorName}
          avatarUrl={row.original.tutorAvatarUrl}
        />
      ),
    })
  }

  columns.push(
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status" },
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <OfferStatusBadge status={row.original.status} />
          {row.original.supersededAt ? (
            <span className="text-xs text-muted-foreground">Digantikan</span>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Ditawarkan",
      meta: { title: "Ditawarkan" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
    {
      accessorKey: "respondedAt",
      header: "Direspons",
      meta: { title: "Direspons" },
      cell: ({ row }) =>
        row.original.respondedAt ? (
          <span className="text-muted-foreground">
            {formatDateTime(row.original.respondedAt)}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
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
            aria-label={`Lihat detail tawaran ${row.original.studentName}`}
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
