import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRightIcon } from "lucide-react"

import { formatPeriodLabel } from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"

export type BillingPeriodSummaryRow = {
  period: string
  periodStart: string
  periodEnd: string
  count: number
  paidCount: number
  unpaidCount: number
  totalAmount: number
  paidAmount: number
  unpaidAmount: number
}

export function createPeriodColumns({
  kind,
  onOpen,
}: {
  kind: "invoice" | "payout"
  onOpen: (period: string) => void
}): ColumnDef<BillingPeriodSummaryRow>[] {
  const isInvoice = kind === "invoice"
  const paidLabel = isInvoice ? "Lunas" : "Sudah Dibayar"
  const unpaidLabel = isInvoice ? "Belum Lunas" : "Belum Dibayar"

  return [
    {
      accessorKey: "period",
      header: "Periode",
      meta: { title: "Periode" },
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => onOpen(row.original.period)}
          className="inline-flex items-center gap-1.5 text-left font-medium underline-offset-4 hover:underline"
        >
          {formatPeriodLabel(row.original.period)}
          <ChevronRightIcon className="size-3.5 text-muted-foreground" />
        </button>
      ),
    },
    {
      accessorKey: "count",
      header: isInvoice ? "Jumlah Invoice" : "Jumlah Rekap",
      meta: { title: isInvoice ? "Jumlah Invoice" : "Jumlah Rekap" },
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.count} {isInvoice ? "invoice" : "rekap"}
        </span>
      ),
    },
    {
      accessorKey: "paidCount",
      header: paidLabel,
      meta: { title: paidLabel },
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.paidCount}</span>
      ),
    },
    {
      accessorKey: "unpaidCount",
      header: unpaidLabel,
      meta: { title: unpaidLabel },
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.unpaidCount}</span>
      ),
    },
    {
      accessorKey: "totalAmount",
      header: isInvoice ? "Total Tagihan" : "Total Honor",
      meta: { title: isInvoice ? "Total Tagihan" : "Total Honor" },
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">
          {formatRupiah(row.original.totalAmount)}
        </span>
      ),
    },
    {
      accessorKey: "unpaidAmount",
      header: isInvoice ? "Belum Dibayar" : "Belum Dibayarkan",
      meta: { title: isInvoice ? "Belum Dibayar" : "Belum Dibayarkan" },
      cell: ({ row }) => (
        <span className="tabular-nums text-muted-foreground">
          {formatRupiah(row.original.unpaidAmount)}
        </span>
      ),
    },
  ]
}
