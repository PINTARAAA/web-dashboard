import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import { ArrowLeftIcon, CheckCircle2Icon } from "lucide-react"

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
  formatDateOnly,
  formatPeriodLabel,
  formatShortDate,
  invoiceDetailQuery,
} from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/invoices/$invoiceId"
)({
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
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [payOpen, setPayOpen] = useState(false)

  const scope = user?.role === "PARENT" ? "parent" : "admin"
  const query = useQuery(invoiceDetailQuery(invoiceId, scope))
  const item = query.data

  if (!user) {
    return null
  }

  const pageLabel = user.role === "ADMIN" ? "Tagihan Wali" : "Tagihan"
  const canPay = user.role === "ADMIN" && item?.status === "ISSUED"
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

                  {canPay && payTarget ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button onClick={() => setPayOpen(true)}>
                        <CheckCircle2Icon data-icon="inline-start" />
                        Tandai Lunas
                      </Button>
                    </div>
                  ) : null}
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
                    </dl>
                  </DetailSection>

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
                              ? formatDateTime(item.paidAt)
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
