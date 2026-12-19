import { IdentityCell } from "@/components/identity-cell"
import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { CheckCircle2Icon, EyeIcon, MoreHorizontalIcon } from "lucide-react"

import { InvoiceStatusBadge } from "@/components/billing/billing-status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UserRole } from "@/lib/api"
import {
  formatPeriodLabel,
  formatShortDate,
  type InvoiceListItem,
} from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"
import { formatDateTime } from "@/lib/utils"

interface InvoiceColumnActions {
  role: UserRole
  onView: (invoice: InvoiceListItem) => void
  onPay: (invoice: InvoiceListItem) => void
}

export function createInvoiceColumns({
  role,
  onView,
  onPay,
}: InvoiceColumnActions): ColumnDef<InvoiceListItem>[] {
  const isAdmin = role === "ADMIN"

  const columns: ColumnDef<InvoiceListItem>[] = [
    {
      accessorKey: "invoiceNumber",
      header: "No. Invoice",
      meta: {
        title: "No. Invoice",
        sortable: true,
        sortKey: "invoiceNumber",
      },
      cell: ({ row }) => (
        <Link
          to="/dashboard/invoices/$invoiceId"
          params={{ invoiceId: row.original.id }}
          className="font-mono text-[13px] font-medium underline-offset-4 hover:underline"
        >
          {row.original.invoiceNumber}
        </Link>
      ),
    },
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
      accessorKey: "sessionCount",
      header: "Sesi",
      meta: { title: "Sesi" },
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.sessionCount} sesi</span>
      ),
    },
    {
      accessorKey: "total",
      header: "Total",
      meta: { title: "Total", sortable: true, sortKey: "total" },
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
      cell: ({ row }) => <InvoiceStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "dueDate",
      header: "Jatuh Tempo",
      meta: { title: "Jatuh Tempo", sortable: true, sortKey: "dueDate" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatShortDate(row.original.dueDate)}
        </span>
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
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const invoice = row.original
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk invoice ${invoice.invoiceNumber}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onView(invoice)}>
                  <EyeIcon />
                  Lihat detail
                </DropdownMenuItem>
                {isAdmin && invoice.status === "ISSUED" ? (
                  <DropdownMenuItem onClick={() => onPay(invoice)}>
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
