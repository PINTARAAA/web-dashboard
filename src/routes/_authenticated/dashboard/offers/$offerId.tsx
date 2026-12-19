import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CalendarCheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  MapPinIcon,
  MessageCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { OfferResponseDialog } from "@/components/offers/offer-response-dialog"
import { OfferStatusBadge } from "@/components/offers/offer-status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@/components/ui/map"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getErrorMessage } from "@/lib/http"
import { offerQuery } from "@/lib/offers"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels } from "@/lib/registrations"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/offers/$offerId"
)({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "TUTOR")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: OfferDetailPage,
})

function DetailSection({
  title,
  description,
  children,
  withDivider = true,
}: {
  title: string
  description: string
  children: React.ReactNode
  withDivider?: boolean
}) {
  return (
    <section
      className={withDivider ? "mb-8 border-b border-border/80 pb-8" : undefined}
    >
      <div className="mb-5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function DetailField({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  )
}

function getWhatsAppUrl(phone: string) {
  const digits = phone.replace(/\D/g, "")
  if (!digits) {
    return null
  }
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`
}

async function copyToClipboard(value: string, message: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
    } else {
      const textarea = document.createElement("textarea")
      textarea.value = value
      textarea.setAttribute("readonly", "")
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand("copy")
      document.body.removeChild(textarea)
    }
    toast.success(message)
  } catch {
    toast.error("Gagal menyalin ke clipboard.")
  }
}

function OfferDetailPage() {
  const { offerId } = Route.useParams()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [responseAction, setResponseAction] = useState<
    "accept" | "reject" | null
  >(null)

  const query = useQuery(offerQuery(offerId))
  const offer = query.data
  const whatsAppUrl = offer?.parent.phone
    ? getWhatsAppUrl(offer.parent.phone)
    : null

  if (!user) {
    return null
  }

  const responseTitle =
    offer?.status === "ACCEPTED"
      ? "Diterima"
      : offer?.status === "REJECTED"
        ? "Ditolak"
        : offer?.status === "CANCELLED"
          ? "Dibatalkan"
          : "Menunggu respons"
  const responseDetail =
    offer?.status === "CANCELLED"
      ? "Dibatalkan otomatis oleh sistem"
      : offer?.respondedAt
        ? formatDateTime(offer.respondedAt)
        : "Belum direspons"
  const responseNodeClass =
    offer?.status === "ACCEPTED"
      ? "size-2.5 rounded-full bg-emerald-500 ring-4 ring-background"
      : offer?.status === "REJECTED" || offer?.status === "CANCELLED"
        ? "size-2.5 rounded-full bg-destructive ring-4 ring-background"
        : "size-3 rounded-full border-2 border-dashed border-amber-500 bg-background ring-4 ring-background"

  return (
    <>
      <PageHeader
        items={[
          { label: "Tawaran Les", to: "/dashboard/offers" },
          { label: offer?.studentName ?? "Detail Tawaran" },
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
                    <Skeleton className="h-4 w-40" />
                  </div>
                  <Skeleton className="h-9 w-28" />
                </div>
              </div>
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="flex flex-col gap-6 lg:col-span-8">
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-28 w-full" />
                  <Skeleton className="h-72 w-full" />
                </div>
                <div className="flex flex-col gap-6 lg:col-span-4">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </div>
            </div>
          ) : query.isError || !offer ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>
                  {query.isError
                    ? getErrorMessage(query.error)
                    : "Tawaran tidak ditemukan."}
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
                  render={<Link to="/dashboard/offers" />}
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
                  className="-ml-2.5 mb-3 w-fit text-muted-foreground"
                  render={<Link to="/dashboard/offers" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
                        <span>Tawaran untuk</span>
                        <InlineIdentity
                          name={offer.studentName}
                          avatarUrl={offer.studentAvatarUrl}
                        />
                      </h1>
                      <OfferStatusBadge status={offer.status} />
                      {offer.supersededAt ? (
                        <Badge variant="outline">Digantikan</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                      <span>Tutor:</span>
                      <InlineIdentity
                        name={offer.tutorName}
                        avatarUrl={offer.tutorAvatarUrl}
                      />
                      <span className="text-border">·</span>
                      <span>
                        {offer.student.levelName} ({offer.student.gradeName})
                      </span>
                    </p>
                  </div>

                  {user.role === "TUTOR" && offer.status === "PENDING" ? (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setResponseAction("reject")}
                      >
                        Tolak
                      </Button>
                      <Button onClick={() => setResponseAction("accept")}>
                        Terima Tawaran
                      </Button>
                    </div>
                  ) : null}

                  {offer.status === "ACCEPTED" && offer.assignmentId ? (
                    <div className="shrink-0">
                      <Button
                        render={
                          user.role === "ADMIN" ? (
                            <Link
                              to="/dashboard/registrations/$registrationId/onboarding"
                              params={{ registrationId: offer.registrationId }}
                            />
                          ) : (
                            <Link to="/dashboard/sessions" />
                          )
                        }
                      >
                        <CalendarCheckIcon data-icon="inline-start" />
                        {user.role === "ADMIN"
                          ? "Buka Onboarding & Jadwal"
                          : "Lihat Sesi Les"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>

              {offer.supersededAt ? (
                <p className="mt-6 rounded-md border border-amber-200/70 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                  Tawaran ini telah digantikan pada{" "}
                  {formatDateTime(offer.supersededAt)}. Slot dapat ditawarkan
                  kembali kepada tutor pengganti.
                </p>
              ) : null}

              <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
                <main className="min-w-0 lg:col-span-8">
                  <DetailSection
                    title="Data Siswa"
                    description="Informasi siswa yang akan diajar."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Nama siswa">
                        <IdentityCell
                          name={offer.student.name}
                          avatarUrl={offer.student.avatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Jenjang / Kelas">
                        {offer.student.levelName} ({offer.student.gradeName})
                      </DetailField>
                      <DetailField label="Tutor">
                        <IdentityCell
                          name={offer.tutorName}
                          avatarUrl={offer.tutorAvatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Status tawaran">
                        <OfferStatusBadge status={offer.status} />
                        {offer.supersededAt ? (
                          <span className="mt-1 block text-xs font-normal text-muted-foreground">
                            Digantikan {formatDateTime(offer.supersededAt)}
                          </span>
                        ) : null}
                      </DetailField>
                    </dl>
                  </DetailSection>

                  <DetailSection
                    title="Data Wali Murid"
                    description="Informasi kontak wali murid yang terhubung dengan siswa."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Nama wali murid">
                        <IdentityCell
                          name={offer.parent.name}
                          avatarUrl={offer.parent.avatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Email">
                        {offer.parent.email ? (
                          <span className="flex items-center gap-1.5">
                            <span>{offer.parent.email}</span>
                            <button
                              type="button"
                              title="Salin email"
                              aria-label="Salin email"
                              onClick={() =>
                                void copyToClipboard(
                                  offer.parent.email ?? "",
                                  "Email wali murid berhasil disalin."
                                )
                              }
                              className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <CopyIcon className="size-3.5" />
                            </button>
                          </span>
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        )}
                      </DetailField>
                      <DetailField
                        label="Nomor telepon"
                        className="sm:col-span-2"
                      >
                        {offer.parent.phone ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono tabular-nums">
                              {offer.parent.phone}
                            </span>
                            {whatsAppUrl ? (
                              <a
                                href={whatsAppUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100/70 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20"
                              >
                                <MessageCircleIcon className="size-3" />
                                WhatsApp
                              </a>
                            ) : null}
                          </div>
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        )}
                      </DetailField>
                    </dl>
                  </DetailSection>

                  <DetailSection
                    title="Kebutuhan Les"
                    description="Slot jadwal rutin yang ditawarkan kepada tutor."
                  >
                    <div className="overflow-hidden rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-4">Hari</TableHead>
                            <TableHead>Jam</TableHead>
                            <TableHead>Mata Pelajaran</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <TableRow className="hover:bg-transparent">
                            <TableCell className="py-3 pl-4 font-semibold">
                              {dayOfWeekLabels[offer.scheduleSlot.dayOfWeek] ??
                                "Hari"}
                            </TableCell>
                            <TableCell className="py-3 font-mono text-[13px] text-muted-foreground tabular-nums">
                              {offer.scheduleSlot.startTime} –{" "}
                              {offer.scheduleSlot.endTime}
                            </TableCell>
                            <TableCell className="min-w-40 py-3 whitespace-normal">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {offer.scheduleSlot.subjects.length === 0 ? (
                                  <span className="text-sm text-muted-foreground">
                                    Belum ada mapel
                                  </span>
                                ) : (
                                  offer.scheduleSlot.subjects.map((subject) => (
                                    <Badge
                                      key={subject.id}
                                      variant="secondary"
                                      className="rounded-full border border-border/70 px-2.5 text-xs font-medium"
                                    >
                                      {subject.name}
                                    </Badge>
                                  ))
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  </DetailSection>

                  <DetailSection
                    title="Lokasi Les"
                    description="Alamat dan titik lokasi tempat les."
                    withDivider={false}
                  >
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          Alamat lengkap
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {offer.location.address}
                        </p>
                      </div>

                      <div>
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Titik Lokasi
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${offer.location.latitude},${offer.location.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            Buka di Maps
                            <ExternalLinkIcon className="size-3" />
                          </a>
                        </div>

                        <div className="h-[250px] w-full overflow-hidden rounded-lg border">
                          <Map
                            center={[
                              offer.location.longitude,
                              offer.location.latitude,
                            ]}
                            zoom={15}
                            scrollZoom={false}
                            className="h-full w-full"
                          >
                            <MapControls position="top-right" showZoom />
                            <MapMarker
                              longitude={offer.location.longitude}
                              latitude={offer.location.latitude}
                            >
                              <MarkerContent>
                                <div className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-lg">
                                  <MapPinIcon className="size-4" />
                                </div>
                              </MarkerContent>
                            </MapMarker>
                          </Map>
                        </div>
                      </div>
                    </div>
                  </DetailSection>
                </main>

                <aside className="min-w-0 lg:col-span-4">
                  <div className="space-y-6 lg:sticky lg:top-20">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Informasi Tawaran
                      </h2>
                      <p className="mt-0.5 mb-6 text-[13px] text-muted-foreground">
                        Waktu pengiriman, respons, dan referensi sistem.
                      </p>

                      <ol className="relative ml-2 space-y-6 border-l border-border">
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className={responseNodeClass} />
                          </span>
                          <p className="text-[13px] font-medium">
                            {responseTitle}
                          </p>
                          <p
                            className={
                              offer.status === "PENDING"
                                ? "mt-0.5 text-xs font-medium text-amber-700 dark:text-amber-400"
                                : "mt-0.5 font-mono text-xs text-muted-foreground tabular-nums"
                            }
                          >
                            {responseDetail}
                          </p>
                        </li>
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className="size-2.5 rounded-full bg-primary ring-4 ring-background" />
                          </span>
                          <p className="text-[13px] font-medium">Ditawarkan</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatDateTime(offer.createdAt)}
                          </p>
                        </li>
                      </ol>

                      <div className="mt-6 space-y-4 border-t border-border/80 pt-5">
                        <div>
                          <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                            ID Tawaran
                          </p>
                          <div className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/50 px-2.5 py-1.5">
                            <code
                              className="truncate font-mono text-[11px] text-muted-foreground"
                              title={offer.id}
                            >
                              {offer.id}
                            </code>
                            <button
                              type="button"
                              title="Salin ID Tawaran"
                              aria-label="Salin ID Tawaran"
                              onClick={() =>
                                void copyToClipboard(
                                  offer.id,
                                  "ID Tawaran berhasil disalin."
                                )
                              }
                              className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <CopyIcon className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        {offer.assignmentId ? (
                          <div>
                            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                              ID Penugasan
                            </p>
                            <div className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/50 px-2.5 py-1.5">
                              <code
                                className="truncate font-mono text-[11px] text-muted-foreground"
                                title={offer.assignmentId}
                              >
                                {offer.assignmentId}
                              </code>
                              <button
                                type="button"
                                title="Salin ID Penugasan"
                                aria-label="Salin ID Penugasan"
                                onClick={() =>
                                  void copyToClipboard(
                                    offer.assignmentId ?? "",
                                    "ID Penugasan berhasil disalin."
                                  )
                                }
                                className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                              >
                                <CopyIcon className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {responseAction ? (
                <OfferResponseDialog
                  offer={{
                    id: offer.id,
                    studentName: offer.studentName,
                  }}
                  action={responseAction}
                  onClose={() => setResponseAction(null)}
                />
              ) : null}
            </>
          )}
        </div>
      </PageContent>
    </>
  )
}
