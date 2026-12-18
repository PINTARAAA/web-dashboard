import type { ReactNode } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  createBillingRun,
  createPayoutRun,
  formatPeriodLabel,
  formatShortDate,
  payInvoice,
  payTutorPayout,
} from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"

export type PayInvoiceTarget = {
  id: string
  invoiceNumber: string
  parentName: string
  total: number
}

export type PayPayoutTarget = {
  id: string
  tutorName: string
  period: string
  total: number
}

function SummaryRow({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  )
}

export function PayInvoiceDialog({
  invoice,
  hasPendingPayment = false,
  onClose,
}: {
  invoice: PayInvoiceTarget
  hasPendingPayment?: boolean
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => payInvoice(invoice.id),
    onSuccess: () => {
      toast.success("Invoice berhasil ditandai lunas.")
      void queryClient.invalidateQueries({ queryKey: ["invoices"] })
      onClose()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tandai invoice lunas via tunai?</DialogTitle>
          <DialogDescription>
            Invoice {invoice.invoiceNumber} milik {invoice.parentName} akan
            ditandai sudah dibayar secara tunai.
            {hasPendingPayment
              ? " Pembayaran online yang masih menunggu akan dihentikan otomatis."
              : ""}
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-2.5 rounded-md border border-border/80 bg-muted/50 p-3 text-sm">
          <SummaryRow label="No. Invoice">{invoice.invoiceNumber}</SummaryRow>
          <SummaryRow label="Wali Murid">{invoice.parentName}</SummaryRow>
          <SummaryRow label="Metode">Tunai</SummaryRow>
          <SummaryRow label="Total Tagihan">
            {formatRupiah(invoice.total)}
          </SummaryRow>
        </dl>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Memproses..." : "Tandai Lunas"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PayPayoutDialog({
  payout,
  onClose,
}: {
  payout: PayPayoutTarget
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => payTutorPayout(payout.id),
    onSuccess: () => {
      toast.success("Honor tutor berhasil ditandai sudah dibayar.")
      void queryClient.invalidateQueries({ queryKey: ["tutor-payouts"] })
      onClose()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tandai honor tutor sebagai sudah dibayar?</DialogTitle>
          <DialogDescription>
            Rekap honor {payout.tutorName} periode{" "}
            {formatPeriodLabel(payout.period)} akan ditandai sudah dibayar.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-2.5 rounded-md border border-border/80 bg-muted/50 p-3 text-sm">
          <SummaryRow label="Tutor">{payout.tutorName}</SummaryRow>
          <SummaryRow label="Periode">
            {formatPeriodLabel(payout.period)}
          </SummaryRow>
          <SummaryRow label="Total Honor">
            {formatRupiah(payout.total)}
          </SummaryRow>
        </dl>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Memproses..." : "Tandai Lunas"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function IssueInvoiceDialog({
  period,
  dueDate,
  invoiceCount,
  sessionCount,
  totalAmount,
  onClose,
}: {
  period: string
  dueDate: string
  invoiceCount: number
  sessionCount: number
  totalAmount: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: () =>
      createBillingRun({
        period,
        ...(dueDate.trim() ? { dueDate: dueDate.trim() } : {}),
      }),
    onSuccess: () => {
      toast.success("Invoice bulanan berhasil diterbitkan.")
      void queryClient.invalidateQueries({ queryKey: ["invoices"] })
      void queryClient.invalidateQueries({ queryKey: ["billing"] })
      void queryClient.invalidateQueries({ queryKey: ["payout-runs"] })
      onClose()
      void navigate({ to: "/dashboard/invoices", search: { period } })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Terbitkan invoice bulanan?</DialogTitle>
          <DialogDescription>
            Invoice untuk periode {formatPeriodLabel(period)} akan diterbitkan.
            Sesi yang sudah ditagihkan akan terkunci dari koreksi kehadiran.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-2.5 rounded-md border border-border/80 bg-muted/50 p-3 text-sm">
          <SummaryRow label="Periode">{formatPeriodLabel(period)}</SummaryRow>
          <SummaryRow label="Jumlah Wali Murid">{invoiceCount}</SummaryRow>
          <SummaryRow label="Jumlah Sesi">{sessionCount}</SummaryRow>
          <SummaryRow label="Total Tagihan">
            {formatRupiah(totalAmount)}
          </SummaryRow>
          <SummaryRow label="Jatuh Tempo">
            {dueDate.trim()
              ? formatShortDate(dueDate.trim())
              : "Akhir bulan penerbitan"}
          </SummaryRow>
        </dl>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Memproses..." : "Terbitkan Invoice"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function IssuePayoutDialog({
  period,
  tutorCount,
  sessionCount,
  totalPayout,
  onClose,
}: {
  period: string
  tutorCount: number
  sessionCount: number
  totalPayout: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: () => createPayoutRun({ period }),
    onSuccess: () => {
      toast.success("Rekap honor tutor berhasil diterbitkan.")
      void queryClient.invalidateQueries({ queryKey: ["payout-runs"] })
      void queryClient.invalidateQueries({ queryKey: ["tutor-payouts"] })
      onClose()
      void navigate({ to: "/dashboard/payouts", search: { period } })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Terbitkan rekap honor tutor?</DialogTitle>
          <DialogDescription>
            Rekap honor untuk periode {formatPeriodLabel(period)} akan
            diterbitkan dari sesi yang sudah ditagihkan ke wali murid.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-2.5 rounded-md border border-border/80 bg-muted/50 p-3 text-sm">
          <SummaryRow label="Periode">{formatPeriodLabel(period)}</SummaryRow>
          <SummaryRow label="Jumlah Tutor">{tutorCount}</SummaryRow>
          <SummaryRow label="Jumlah Sesi">{sessionCount}</SummaryRow>
          <SummaryRow label="Total Honor">
            {formatRupiah(totalPayout)}
          </SummaryRow>
        </dl>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Memproses..." : "Terbitkan Honor"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
