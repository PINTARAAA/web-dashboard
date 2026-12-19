import { UserAvatar } from "@/components/user-avatar"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { CheckCircle2Icon, EyeIcon, MoreHorizontalIcon } from "lucide-react"

import { TutorPayoutStatusBadge } from "@/components/billing/billing-status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UserRole } from "@/lib/api"
import { formatPeriodLabel, type TutorPayoutListItem } from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"
import { formatDateTime } from "@/lib/utils"

interface PayoutColumnActions {
  role: UserRole
  onView: (payout: TutorPayoutListItem) => void
  onPay: (payout: TutorPayoutListItem) => void
}

export function createPayoutColumns({
  role,
  onView,
  onPay,
}: PayoutColumnActions): ColumnDef<TutorPayoutListItem>[] {
  const isAdmin = role === "ADMIN"

  const columns: ColumnDef<TutorPayoutListItem>[] = [
    {
      accessorKey: "period",
      header: "Periode",
      meta: { title: "Periode", sortable: true, sortKey: "period" },
      cell: ({ row }) => (
        <span className="font-medium">
          {formatPeriodLabel(row.original.period)}
        </span>
      ),
    },
  ]

  if (isAdmin) {
    columns.push({
      accessorKey: "tutorName",
      header: "Tutor",
      meta: { title: "Tutor" },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={row.original.tutorName}
            avatarUrl={row.original.tutorAvatarUrl}
          />
          <Link
            to="/dashboard/payouts/$payoutId"
            params={{ payoutId: row.original.id }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {row.original.tutorName}
          </Link>
        </div>
      ),
    })
  }

  columns.push(
    {
      accessorKey: "sessionCount",
      header: "Sesi",
      meta: { title: "Sesi" },
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.sessionCount} sesi</span>
      ),
    },
    {
      accessorKey: "total",
      header: "Total Honor",
      meta: { title: "Total Honor", sortable: true, sortKey: "total" },
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">
          {formatRupiah(row.original.total)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status", sortable: true, sortKey: "status" },
      cell: ({ row }) => (
        <TutorPayoutStatusBadge status={row.original.status} />
      ),
    },
    {
      accessorKey: "issuedAt",
      header: "Terbit",
      meta: { title: "Terbit", sortable: true, sortKey: "issuedAt" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatDateTime(row.original.issuedAt)}
        </span>
      ),
    },
    {
      accessorKey: "paidAt",
      header: "Dibayar",
      meta: { title: "Dibayar" },
      cell: ({ row }) =>
        row.original.paidAt ? (
          <span className="text-muted-foreground">
            {formatDateTime(row.original.paidAt)}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const payout = row.original
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk rekap honor ${payout.tutorName}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onView(payout)}>
                  <EyeIcon />
                  Lihat detail
                </DropdownMenuItem>
                {isAdmin && payout.status === "ISSUED" ? (
                  <DropdownMenuItem onClick={() => onPay(payout)}>
                    <CheckCircle2Icon />
                    Tandai lunas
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
