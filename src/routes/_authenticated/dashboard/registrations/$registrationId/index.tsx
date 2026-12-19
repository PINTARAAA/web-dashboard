import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  ExternalLinkIcon,
  MapPinIcon,
  MessageCircleIcon,
  PencilIcon,
  RotateCcwIcon,
  UserPlusIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import {
  RejectRegistrationDialog,
  ResubmitRegistrationDialog,
  VerifyRegistrationDialog,
} from "@/components/registrations/registration-dialogs"
import { RegistrationStatusBadge } from "@/components/registrations/registration-status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery } from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"
import {
  dayOfWeekLabels,
  registrationQuery,
  studentGenderLabels,
} from "@/lib/registrations"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/registrations/$registrationId/"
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
  component: RegistrationDetailPage,
})

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
})

function formatDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function getWhatsAppUrl(phone: string) {
  const digits = phone.replace(/\D/g, "")
  if (!digits) {
    return null
  }
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`
}

function calculateAge(birthDate: string) {
  const birth = new Date(`${birthDate}T00:00:00`)
  if (Number.isNaN(birth.getTime())) {
    return null
  }

  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birth.getDate())
  ) {
    age -= 1
  }
  return age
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

function RegistrationDetailPage() {
  const { registrationId } = Route.useParams()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [action, setAction] = useState<"verify" | "reject" | "resubmit" | null>(
    null
  )

  const query = useQuery(registrationQuery(registrationId))
  const detail = query.data
  const levelsQuery = useQuery(educationLevelsQuery(false, true))

  if (!user) {
    return null
  }

  const canEdit =
    detail &&
    (user.role === "ADMIN" ||
      (user.role === "PARENT" &&
        (detail.status === "PENDING" || detail.status === "REJECTED")))
  const canVerify = detail && user.role === "ADMIN" && detail.status === "PENDING"
  const canReject = canVerify
  const canResubmit = detail?.status === "REJECTED"
  const canChooseTutor =
    detail && user.role === "ADMIN" && detail.status === "VERIFIED"
  const hasActions = Boolean(canEdit || canReject || canResubmit)
  const age = detail ? calculateAge(detail.student.birthDate) : null
  const whatsAppUrl = detail?.parent.phone
    ? getWhatsAppUrl(detail.parent.phone)
    : null
  const levelTariff = detail
    ? ((levelsQuery.data ?? []).find(
        (level) => level.id === detail.student.grade.levelId
      )?.activeTariff ?? null)
    : null

  const reviewedTitle =
    detail?.status === "VERIFIED"
      ? "Ditinjau & Diverifikasi"
      : detail?.status === "REJECTED"
        ? "Ditinjau & Ditolak"
        : "Ditinjau"
  const reviewedDetail = detail?.reviewedAt
    ? formatDateTime(detail.reviewedAt)
    : "Menunggu peninjauan"
  const reviewedNodeClass =
    detail?.status === "VERIFIED"
      ? "size-2.5 rounded-full bg-emerald-500 ring-4 ring-background"
      : detail?.status === "REJECTED"
        ? "size-2.5 rounded-full bg-destructive ring-4 ring-background"
        : "size-3 rounded-full border-2 border-dashed border-amber-500 bg-background ring-4 ring-background"

  return (
    <>
      <PageHeader
        items={[
          { label: "Pendaftaran Siswa", to: "/dashboard/registrations" },
          { label: detail?.student.name ?? "Detail Pendaftaran" },
        ]}
      />
      <PageContent>
        <div className="mx-auto w-full max-w-6xl">
          {query.isLoading ? (
            <div className="flex flex-col gap-6">
              <div className="border-b border-border/80 pb-7">
                <Skeleton className="mb-3 h-4 w-32" />
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-80" />
                  </div>
                  <Skeleton className="h-9 w-28" />
                </div>
              </div>
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="flex flex-col gap-6 lg:col-span-8">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-40 w-full" />
                  <Skeleton className="h-72 w-full" />
                </div>
                <div className="flex flex-col gap-6 lg:col-span-4">
                  <Skeleton className="h-40 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              </div>
            </div>
          ) : query.isError || !detail ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>
                  {query.isError
                    ? getErrorMessage(query.error)
                    : "Pendaftaran tidak ditemukan."}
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
                  onClick={() =>
                    void navigate({ to: "/dashboard/registrations" })
                  }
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
                  onClick={() =>
                    void navigate({ to: "/dashboard/registrations" })
                  }
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
                        <InlineIdentity
                          name={detail.student.name}
                          avatarUrl={detail.student.avatarUrl}
                        />
                      </h1>
                      <RegistrationStatusBadge
                        status={detail.workflowStatus}
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {canVerify ? (
                      <Button onClick={() => setAction("verify")}>
                        <CheckIcon data-icon="inline-start" />
                        Verifikasi
                      </Button>
                    ) : null}
                    {hasActions ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={<Button variant="outline" />}
                        >
                          Aksi
                          <ChevronDownIcon />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-auto whitespace-nowrap"
                        >
                          {canEdit ? (
                            <DropdownMenuItem
                              onClick={() =>
                                void navigate({
                                  to: "/dashboard/registrations/$registrationId/edit",
                                  params: { registrationId: detail.id },
                                })
                              }
                            >
                              <PencilIcon />
                              Edit jadwal
                            </DropdownMenuItem>
                          ) : null}
                          {canResubmit ? (
                            <DropdownMenuItem
                              onClick={() => setAction("resubmit")}
                            >
                              <RotateCcwIcon />
                              Ajukan ulang
                            </DropdownMenuItem>
                          ) : null}
                          {canChooseTutor ? (
                            <DropdownMenuItem
                              onClick={() =>
                                void navigate({
                                  to: "/dashboard/registrations/$registrationId/onboarding",
                                  params: { registrationId: detail.id },
                                })
                              }
                            >
                              <UserPlusIcon />
                              Plot tutor
                            </DropdownMenuItem>
                          ) : null}
                          {canReject ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setAction("reject")}
                              >
                                <XCircleIcon />
                                Tolak pendaftaran
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                </div>
              </div>

              {detail.status === "REJECTED" ? (
                <div className="mt-6 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  <p className="font-medium">Pendaftaran ditolak</p>
                  <p className="mt-1">
                    {detail.rejectionReason ??
                      "Tidak ada alasan penolakan yang tercatat."}
                  </p>
                  {user.role === "PARENT" ? (
                    <p className="mt-2 text-destructive/80">
                      Perbaiki jadwal pendaftaran lalu ajukan ulang untuk ditinjau
                      kembali oleh Admin.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
                <main className="min-w-0 lg:col-span-8">
                  <DetailSection
                    title="Data Siswa & Akademik"
                    description="Informasi identitas dan jenjang pendidikan siswa."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Nama siswa">
                        <IdentityCell
                          name={detail.student.name}
                          avatarUrl={detail.student.avatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Jenis kelamin">
                        {studentGenderLabels[detail.student.gender]}
                      </DetailField>
                      <DetailField label="Tanggal lahir">
                        {formatDateOnly(detail.student.birthDate)}
                        {age !== null ? (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            ({age} tahun)
                          </span>
                        ) : null}
                      </DetailField>
                      <DetailField label="Nama sekolah">
                        {detail.student.schoolName}
                      </DetailField>
                      <DetailField label="Jenjang">
                        {detail.student.grade.levelName} (
                        {detail.student.grade.levelCode})
                      </DetailField>
                      <DetailField label="Kelas">
                        {detail.student.grade.name}
                      </DetailField>
                      <DetailField
                        label="Catatan identitas"
                        className="sm:col-span-2"
                      >
                        {detail.student.identityNotes ? (
                          detail.student.identityNotes
                        ) : (
                          <span className="text-sm font-normal text-muted-foreground italic">
                            Tidak ada catatan tambahan
                          </span>
                        )}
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
                          name={detail.parent.name}
                          avatarUrl={detail.parent.avatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Email">
                        {detail.parent.email ? (
                          <span className="flex items-center gap-1.5">
                            <span>{detail.parent.email}</span>
                            <button
                              type="button"
                              title="Salin email"
                              aria-label="Salin email"
                              onClick={() =>
                                void copyToClipboard(
                                  detail.parent.email ?? "",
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
                        {detail.parent.phone ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono tabular-nums">
                              {detail.parent.phone}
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
                    title="Alamat & Titik Lokasi"
                    description="Lokasi tempat tinggal dan titik koordinat untuk pelaksanaan les."
                  >
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          Alamat lengkap
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {detail.student.address}
                        </p>
                      </div>

                      <div>
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Titik Lokasi
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${detail.student.latitude},${detail.student.longitude}`}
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
                              detail.student.longitude,
                              detail.student.latitude,
                            ]}
                            zoom={15}
                            scrollZoom={false}
                            className="h-full w-full"
                          >
                            <MapControls position="top-right" showZoom />
                            <MapMarker
                              longitude={detail.student.longitude}
                              latitude={detail.student.latitude}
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

                  <DetailSection
                    title="Jadwal Les"
                    description="Slot jadwal beserta mata pelajaran yang ditempuh pada tiap slot."
                    withDivider={false}
                  >
                    {detail.scheduleSlots.length === 0 ? (
                      <p className="rounded-md border py-4 text-center text-sm text-muted-foreground">
                        Belum ada slot jadwal.
                      </p>
                    ) : (
                      <div className="overflow-hidden rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead className="pl-4">Hari</TableHead>
                              <TableHead>Jam</TableHead>
                              <TableHead>Mata Pelajaran</TableHead>
                              <TableHead>Tutor</TableHead>
                              {canChooseTutor ? (
                                <TableHead className="w-28 pr-4 text-right">
                                  Aksi
                                </TableHead>
                              ) : null}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {detail.scheduleSlots.map((slot) => (
                              <TableRow
                                key={slot.id}
                                className="hover:bg-transparent"
                              >
                                <TableCell className="py-3 pl-4 font-semibold">
                                  {dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}
                                </TableCell>
                                <TableCell className="py-3 font-mono text-[13px] text-muted-foreground tabular-nums">
                                  {slot.startTime} – {slot.endTime}
                                </TableCell>
                                <TableCell className="min-w-40 py-3 whitespace-normal">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {slot.subjects.length === 0 ? (
                                      <span className="text-sm text-muted-foreground">
                                        Belum ada mapel
                                      </span>
                                    ) : (
                                      slot.subjects.map((subject) => (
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
                                <TableCell className="min-w-40 py-3 whitespace-normal">
                                  {slot.tutor ? (
                                    <IdentityCell
                                      name={slot.tutor.name}
                                      avatarUrl={slot.tutor.avatarUrl}
                                      nameClassName="text-sm font-medium"
                                    />
                                  ) : (
                                    <span className="text-sm text-muted-foreground">
                                      Belum ada tutor yang dipilih
                                    </span>
                                  )}
                                </TableCell>
                                {canChooseTutor ? (
                                  <TableCell className="py-3 pr-4 text-right">
                                    <Link
                                      to="/dashboard/registrations/$registrationId/onboarding"
                                      params={{ registrationId: detail.id }}
                                      className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
                                    >
                                      Pilih Tutor
                                      <ArrowRightIcon className="size-3.5" />
                                    </Link>
                                  </TableCell>
                                ) : null}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </DetailSection>
                </main>

                <aside className="min-w-0 lg:col-span-4">
                  <div className="space-y-6 lg:sticky lg:top-20">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Informasi Pendaftaran
                      </h2>
                      <p className="mt-0.5 mb-5 text-[13px] text-muted-foreground">
                        Riwayat waktu pengajuan dan verifikasi.
                      </p>

                      <ol className="relative ml-2 space-y-6 border-l border-border">
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className="size-2.5 rounded-full bg-primary ring-4 ring-background" />
                          </span>
                          <p className="text-[13px] font-medium">
                            Terakhir diperbarui
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatDateTime(detail.updatedAt)}
                          </p>
                        </li>
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className={reviewedNodeClass} />
                          </span>
                          <p className="text-[13px] font-medium">
                            {reviewedTitle}
                          </p>
                          <p
                            className={
                              detail.status === "PENDING"
                                ? "mt-0.5 text-xs font-medium text-amber-700 dark:text-amber-400"
                                : "mt-0.5 font-mono text-xs text-muted-foreground tabular-nums"
                            }
                          >
                            {reviewedDetail}
                          </p>
                        </li>
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className="size-2.5 rounded-full bg-foreground ring-4 ring-background" />
                          </span>
                          <p className="text-[13px] font-medium">
                            Dikirim oleh Wali Murid
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatDateTime(detail.submittedAt)}
                          </p>
                        </li>
                      </ol>
                    </div>

                    <div className="rounded-lg bg-muted/50 p-4">
                      <p className="mb-3 text-xs font-semibold">
                        Ringkasan Biaya
                      </p>
                      {levelsQuery.isLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-full" />
                        </div>
                      ) : levelTariff ? (
                        <>
                          <div className="space-y-2 text-[13px]">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-muted-foreground">
                                Tarif per sesi
                                {levelTariff.sessionDurationMinutes
                                  ? ` (${levelTariff.sessionDurationMinutes} menit)`
                                  : ""}
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatRupiah(levelTariff.pricePerSession)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-muted-foreground">
                                Total/minggu
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatRupiah(
                                  levelTariff.pricePerSession *
                                    detail.sessionsPerWeek
                                )}
                              </span>
                            </div>
                          </div>
                          <div className="my-3 border-t border-border/80" />
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[13px] font-medium">
                              Estimasi/bulan
                            </span>
                            <span className="font-mono text-sm font-semibold tabular-nums">
                              {formatRupiah(
                                levelTariff.pricePerSession *
                                  detail.sessionsPerWeek *
                                  4
                              )}
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Tarif untuk jenjang ini belum tersedia.
                        </p>
                      )}
                    </div>
                  </div>
                </aside>
              </div>

              {action === "verify" ? (
                <VerifyRegistrationDialog
                  registration={{
                    id: detail.id,
                    studentName: detail.student.name,
                  }}
                  onClose={() => setAction(null)}
                />
              ) : null}
              {action === "reject" ? (
                <RejectRegistrationDialog
                  registration={{
                    id: detail.id,
                    studentName: detail.student.name,
                  }}
                  onClose={() => setAction(null)}
                />
              ) : null}
              {action === "resubmit" ? (
                <ResubmitRegistrationDialog
                  registration={{
                    id: detail.id,
                    studentName: detail.student.name,
                  }}
                  onClose={() => setAction(null)}
                />
              ) : null}
            </>
          )}
        </div>
      </PageContent>
    </>
  )
}
