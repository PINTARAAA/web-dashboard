import { useEffect, useRef, useState } from "react"
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CreditCardIcon,
  RefreshCwIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  PayInvoiceDialog,
  type PayInvoiceTarget,
} from "@/components/billing/billing-dialogs"
import { InvoiceStatusBadge } from "@/components/billing/billing-status-badge"
import {
  CopyableId,
  DetailField,
  DetailSection,
  TimelineItem,
} from "@/components/billing/detail-section"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  createInvoicePayment,
  formatDateOnly,
  formatPeriodLabel,
  formatShortDate,
  invoiceDetailQuery,
  invoicePaymentMethodLabels,
  isActivePaymentStatus,
  paymentTransactionStatusLabels,
  syncInvoicePayment,
  syncMyInvoicePayment,
} from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/invoices/$invoiceId"
)({
  validateSearch: (
    search: Record<string, unknown>
  ): {
    payment?: string
    order_id?: string
    status_code?: string
    transaction_status?: string
  } => ({
    payment: typeof search.payment === "string" ? search.payment : undefined,
    order_id: typeof search.order_id === "string" ? search.order_id : undefined,
    status_code:
      typeof search.status_code === "string" ? search.status_code : undefined,
    transaction_status:
      typeof search.transaction_status === "string"
        ? search.transaction_status
        : undefined,
  }),
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: InvoiceDetailPage,
})

function InvoiceDetailPage() {
  const { invoiceId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [payOpen, setPayOpen] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const syncedOrderRef = useRef<string | null>(null)

  const scope = user?.role === "PARENT" ? "parent" : "admin"
  const query = useQuery({
    ...invoiceDetailQuery(invoiceId, scope),
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: (current) => {
      const data = current.state.data
      if (
        data?.status === "ISSUED" &&
        data.payment &&
        isActivePaymentStatus(data.payment.status)
      ) {
        return 5000
      }
      return false
    },
  })
  const item = query.data
  const paymentMutation = useMutation({
    mutationFn: () => createInvoicePayment(invoiceId),
    onSuccess: (data) => {
      setIsRedirecting(true)
      window.location.assign(data.redirectUrl)
    },
    onError: (error) => {
      setIsRedirecting(false)
      toast.error(getErrorMessage(error))
    },
  })
  const syncMutation = useMutation({
    mutationFn: (orderId?: string) =>
      scope === "parent"
        ? syncMyInvoicePayment(invoiceId, orderId)
        : syncInvoicePayment(invoiceId, orderId),
    onSuccess: (detail) => {
      queryClient.setQueryData(
        invoiceDetailQuery(invoiceId, scope).queryKey,
        detail
      )
      void queryClient.invalidateQueries({ queryKey: ["invoices"] })
      if (detail.status === "PAID") {
        toast.success("Pembayaran berhasil dikonfirmasi. Invoice telah lunas.")
      } else if (detail.payment?.status === "EXPIRED") {
        toast.info("Transaksi pembayaran sudah kedaluwarsa.")
      } else if (
        detail.payment &&
        isActivePaymentStatus(detail.payment.status)
      ) {
        toast.info("Pembayaran masih menunggu konfirmasi dari Midtrans.")
      } else if (detail.payment) {
        toast.info(
          `Status pembayaran: ${paymentTransactionStatusLabels[detail.payment.status]}.`
        )
      }
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const syncPaymentStatus = syncMutation.mutate

  useEffect(() => {
    if (search.payment !== "finish" || !search.order_id) return
    const orderId = search.order_id
    if (syncedOrderRef.current === orderId) return
    syncedOrderRef.current = orderId
    syncPaymentStatus(orderId)
    void navigate({
      search: (previous) => ({
        ...previous,
        payment: undefined,
        order_id: undefined,
        status_code: undefined,
        transaction_status: undefined,
      }),
      replace: true,
    })
  }, [search.payment, search.order_id, navigate, syncPaymentStatus])

  if (!user) {
    return null
  }

  const pageLabel = user.role === "ADMIN" ? "Tagihan Wali" : "Tagihan"
  const canPay = user.role === "ADMIN" && item?.status === "ISSUED"
  const paymentActive = item?.payment
    ? isActivePaymentStatus(item.payment.status)
    : false
  const payTarget: PayInvoiceTarget | null = item
    ? {
        id: item.id,
        invoiceNumber: item.invoiceNumber,
        parentName: item.parentName,
        total: item.total,
      }
    : null

  return (
    <>
      <PageHeader
        items={[
          { label: pageLabel, to: "/dashboard/invoices" },
          { label: item?.invoiceNumber ?? "Detail Invoice" },
        ]}
      />
      <PageContent>
        <div className="mx-auto w-full max-w-6xl">
          {query.isLoading ? (
            <div className="flex flex-col gap-6">
              <div className="border-b border-border/80 pb-7">
                <Skeleton className="mb-3 h-4 w-28" />
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                  <Skeleton className="h-9 w-28" />
                </div>
              </div>
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="flex flex-col gap-6 lg:col-span-8">
                  <Skeleton className="h-40 w-full" />
                  <Skeleton className="h-72 w-full" />
                </div>
                <div className="flex flex-col gap-6 lg:col-span-4">
                  <Skeleton className="h-48 w-full" />
                </div>
              </div>
            </div>
          ) : query.isError || !item ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>
                  {query.isError
                    ? getErrorMessage(query.error)
                    : "Invoice tidak ditemukan."}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void query.refetch()}
                >
                  Coba lagi
                </Button>
              </div>
              <div>
                <Button
                  variant="outline"
                  render={<Link to="/dashboard/invoices" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-border/80 pb-7">
                <Button
                  variant="ghost"
                  size="sm"
                  className="mb-3 -ml-2.5 w-fit text-muted-foreground"
                  render={<Link to="/dashboard/invoices" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-mono text-2xl font-semibold tracking-tight">
                        {item.invoiceNumber}
                      </h1>
                      <InvoiceStatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {formatPeriodLabel(item.period)}
                      {user.role === "ADMIN" ? (
                        <>
                          <span className="mx-1.5 text-border">·</span>
                          {item.parentName}
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {user.role === "PARENT" &&
                    item.status === "ISSUED" ? (
                      <Button
                        disabled={
                          paymentMutation.isPending || isRedirecting
                        }
                        onClick={() => paymentMutation.mutate()}
                      >
                        <CreditCardIcon data-icon="inline-start" />
                        {paymentMutation.isPending || isRedirecting
                          ? "Mengarahkan..."
                          : paymentActive
                            ? "Lanjutkan Pembayaran"
                            : "Bayar Online"}
                      </Button>
                    ) : null}
                    {canPay && payTarget ? (
                      <Button onClick={() => setPayOpen(true)}>
                        <CheckCircle2Icon data-icon="inline-start" />
                        Tandai Lunas
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
                <main className="min-w-0 lg:col-span-8">
                  <DetailSection
                    title="Ringkasan Invoice"
                    description="Informasi periode, jatuh tempo, dan status pembayaran invoice."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Periode">
                        {formatPeriodLabel(item.period)}
                      </DetailField>
                      <DetailField label="Jatuh tempo">
                        {formatDateOnly(item.dueDate)}
                      </DetailField>
                      {user.role === "ADMIN" ? (
                        <DetailField label="Wali Murid">
                          {item.parentName}
                        </DetailField>
                      ) : null}
                      <DetailField label="Total Tagihan">
                        <span className="tabular-nums">
                          {formatRupiah(item.total)}
                        </span>
                      </DetailField>
                      <DetailField label="Tanggal terbit">
                        {formatDateTime(item.issuedAt)}
                      </DetailField>
                      <DetailField label="Tanggal lunas">
                        {item.paidAt ? (
                          formatDateTime(item.paidAt)
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            Belum lunas
                          </span>
                        )}
                      </DetailField>
                      {item.status === "PAID" ? (
                        <DetailField label="Metode pembayaran">
                          {item.paymentMethod
                            ? invoicePaymentMethodLabels[item.paymentMethod]
                            : "-"}
                        </DetailField>
                      ) : null}
                    </dl>
                  </DetailSection>

                  {item.payment ? (
                    <DetailSection
                      title="Pembayaran Online"
                      description="Transaksi payment gateway terakhir untuk invoice ini."
                    >
                      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                        <DetailField label="Order ID">
                          <span className="font-mono text-xs">
                            {item.payment.orderId}
                          </span>
                        </DetailField>
                        <DetailField label="Status">
                          {paymentTransactionStatusLabels[
                            item.payment.status
                          ]}
                        </DetailField>
                        <DetailField label="Tipe pembayaran">
                          {item.payment.paymentType ?? "-"}
                        </DetailField>
                        <DetailField label="Kedaluwarsa">
                          {item.payment.expiresAt
                            ? formatDateTime(item.payment.expiresAt)
                            : "-"}
                        </DetailField>
                        {item.payment.transactionId ? (
                          <DetailField label="Transaction ID">
                            <span className="font-mono text-xs">
                              {item.payment.transactionId}
                            </span>
                          </DetailField>
                        ) : null}
                        {item.payment.settledAt ? (
                          <DetailField label="Waktu lunas">
                            {formatDateTime(item.payment.settledAt)}
                          </DetailField>
                        ) : null}
                      </dl>
                      {item.status === "ISSUED" && paymentActive ? (
                        <p className="mt-4 rounded-md border border-border/80 bg-muted/40 px-3 py-2 text-[13px] text-muted-foreground">
                          Selesaikan pembayaran di halaman Midtrans. Status
                          invoice akan diperbarui otomatis setelah pembayaran
                          diterima.
                        </p>
                      ) : null}
                      {item.status === "ISSUED" &&
                      item.payment.status === "EXPIRED" ? (
                        <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[13px] text-amber-700 dark:text-amber-400">
                          Transaksi sebelumnya sudah kedaluwarsa. Buat
                          pembayaran online baru untuk melanjutkan.
                        </p>
                      ) : null}
                      {item.status === "ISSUED" ? (
                        <div className="mt-4">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={syncMutation.isPending}
                            onClick={() => {
                              if (item.payment) {
                                syncMutation.mutate(item.payment.orderId)
                              }
                            }}
                          >
                            <RefreshCwIcon data-icon="inline-start" />
                            {syncMutation.isPending
                              ? "Memeriksa..."
                              : "Cek Status Pembayaran"}
                          </Button>
                        </div>
                      ) : null}
                    </DetailSection>
                  ) : null}

                  <DetailSection
                    title="Rincian Tagihan"
                    description="Sesi les yang ditagihkan pada invoice ini, dikelompokkan per siswa."
                    withDivider={false}
                  >
                    {item.students.length === 0 ? (
                      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
                        Invoice ini belum memiliki rincian sesi.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {item.students.map((student) => (
                          <div
                            key={student.studentId}
                            className="overflow-hidden rounded-lg border border-border/80"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/30 px-4 py-3">
                              <div>
                                <p className="text-sm font-medium">
                                  {student.studentName}
                                </p>
                                <p className="text-xs text-muted-foreground tabular-nums">
                                  {student.sessionCount} sesi
                                </p>
                              </div>
                              <p className="text-sm font-medium tabular-nums">
                                {formatRupiah(student.total)}
                              </p>
                            </div>
                            <Table>
                              <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                  <TableHead className="pl-4">
                                    Tanggal
                                  </TableHead>
                                  <TableHead>Mata Pelajaran</TableHead>
                                  <TableHead>Durasi</TableHead>
                                  <TableHead className="pr-4 text-right">
                                    Nominal
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {student.items.map((line) => (
                                  <TableRow key={line.id}>
                                    <TableCell className="pl-4 font-medium">
                                      {formatShortDate(line.sessionDate)}
                                    </TableCell>
                                    <TableCell className="whitespace-normal text-muted-foreground">
                                      {line.subjectNames.length > 0
                                        ? line.subjectNames.join(", ")
                                        : "-"}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground tabular-nums">
                                      {line.durationMinutes} menit
                                    </TableCell>
                                    <TableCell className="pr-4 text-right font-medium tabular-nums">
                                      {formatRupiah(line.amount)}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        ))}
                      </div>
                    )}
                  </DetailSection>
                </main>

                <aside className="min-w-0 lg:col-span-4">
                  <div className="space-y-6 lg:sticky lg:top-20">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Informasi Invoice
                      </h2>
                      <p className="mt-0.5 mb-6 text-[13px] text-muted-foreground">
                        Riwayat penerbitan dan pembayaran invoice.
                      </p>

                      <ol className="relative ml-2 space-y-6 border-l border-border">
                        <TimelineItem
                          active
                          title="Diterbitkan"
                          detail={formatDateTime(item.issuedAt)}
                        />
                        <TimelineItem
                          active={Boolean(item.paidAt)}
                          title="Pembayaran"
                          detail={
                            item.paidAt
                              ? `${formatDateTime(item.paidAt)}${
                                  item.paymentMethod
                                    ? ` · ${invoicePaymentMethodLabels[item.paymentMethod]}`
                                    : ""
                                }`
                              : paymentActive
                                ? "Menunggu konfirmasi pembayaran"
                                : "Menunggu pembayaran"
                          }
                        />
                      </ol>

                      <div className="mt-6 space-y-4 border-t border-border/80 pt-5">
                        <CopyableId label="ID Invoice" value={item.id} />
                        <CopyableId
                          label="No. Invoice"
                          value={item.invoiceNumber}
                        />
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {payOpen && payTarget ? (
                <PayInvoiceDialog
                  invoice={payTarget}
                  hasPendingPayment={paymentActive}
                  onClose={() => setPayOpen(false)}
                />
              ) : null}
            </>
          )}
        </div>
      </PageContent>
    </>
  )
}
