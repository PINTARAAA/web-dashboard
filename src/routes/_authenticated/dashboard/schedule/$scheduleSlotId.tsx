import { InlineIdentity } from "@/components/identity-cell"
import { useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  ClipboardCheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  MapPinIcon,
  MessageCircleIcon,
  PlusIcon,
} from "lucide-react"
import { toast } from "sonner"

import { DataTable } from "@/components/data-table/data-table"
import {
  CreateLessonRequestDialog,
  LeaveChangeDialog,
} from "@/components/lesson-requests/create-lesson-request-dialog"
import { LessonRequestStatusBadge } from "@/components/lesson-requests/lesson-request-status-badge"
import { LessonRequestTypeBadge } from "@/components/lesson-requests/lesson-request-type-badge"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { ScheduleAdjustmentsTable } from "@/components/schedules/schedule-adjustments"
import { ScheduleEffectiveStateBadge } from "@/components/schedules/schedule-effective-state-badge"
import { createScheduleSessionColumns } from "@/components/schedules/schedule-session-columns"
import { AttendanceFormDialog } from "@/components/sessions/attendance-form-dialog"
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
import {
  formatRequestSummary,
  getLeaveChangeBounds,
  isBlockedEffectiveState,
  isPendingRequestStatus,
  lessonRequestsQuery,
  type ScheduleSlotAdjustment,
} from "@/lib/lesson-requests"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels } from "@/lib/registrations"
import {
  resolveSlotSchedule,
  scheduleSlotQuery,
} from "@/lib/schedules"
import { sessionsQuery } from "@/lib/sessions"
import { formatDateTime, todayUtcDateOnly } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/schedule/$scheduleSlotId"
)({
  component: ScheduleDetailPage,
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
      className={
        withDivider ? "mb-8 border-b border-border/80 pb-8" : undefined
      }
    >
      <div className="mb-5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {description}
        </p>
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

function CopyableId({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/50 px-2.5 py-1.5">
        <code
          className="truncate font-mono text-[11px] text-muted-foreground"
          title={value}
        >
          {value}
        </code>
        <button
          type="button"
          title={`Salin ${label}`}
          aria-label={`Salin ${label}`}
          onClick={() => void copyToClipboard(value, `${label} berhasil disalin.`)}
          className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <CopyIcon className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

function StatItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border/80 px-3 py-2.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums">{value}</p>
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

function ScheduleDetailPage() {
  const { scheduleSlotId } = Route.useParams()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [leaveChangeAdjustment, setLeaveChangeAdjustment] =
    useState<ScheduleSlotAdjustment | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const query = useQuery(scheduleSlotQuery(scheduleSlotId))
  const item = query.data

  const sessionsParams = useMemo(
    () => ({
      scheduleSlotId,
      page,
      limit: pageSize,
    }),
    [scheduleSlotId, page, pageSize]
  )
  const historyQuery = useQuery({
    ...sessionsQuery(sessionsParams),
    placeholderData: keepPreviousData,
  })
  const slotRequestsQuery = useQuery(
    lessonRequestsQuery({ scheduleSlotId, limit: 20 })
  )
  const slotRequests = slotRequestsQuery.data?.data ?? []
  const pendingRequest = slotRequests.find((request) =>
    isPendingRequestStatus(request.status)
  )

  const columns = useMemo(
    () =>
      createScheduleSessionColumns({
        onView: (sessionItem) =>
          void navigate({
            to: "/dashboard/sessions/$sessionId",
            params: { sessionId: sessionItem.id },
          }),
      }),
    [navigate]
  )

  if (!user) {
    return null
  }

  const canRecordAttendance =
    item !== undefined &&
    item.isActive &&
    !isBlockedEffectiveState(item.effectiveState) &&
    (user.role === "ADMIN" ||
      (user.role === "TUTOR" && item.tutor.id === user.id))

  const canCreateRequest =
    item !== undefined &&
    item.isActive &&
    item.effectiveState !== "STOPPED" &&
    (user.role === "PARENT" ||
      (user.role === "TUTOR" && item.tutor.id === user.id))

  const effectivePattern =
    item !== undefined
      ? resolveSlotSchedule(item, todayUtcDateOnly())
      : null

  const loading =
    historyQuery.isLoading ||
    (historyQuery.isFetching && historyQuery.isPlaceholderData)
  const whatsAppUrl = item?.parent.phone
    ? getWhatsAppUrl(item.parent.phone)
    : null

  return (
    <>
      <PageHeader
        items={[
          { label: "Jadwal Les", to: "/dashboard/schedule" },
          { label: item ? item.student.name : "Detail Jadwal" },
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
          ) : query.isError || !item ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>
                  {query.isError
                    ? getErrorMessage(query.error)
                    : "Jadwal les tidak ditemukan."}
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
                  render={<Link to="/dashboard/schedule" />}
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
                  render={<Link to="/dashboard/schedule" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
                        <span>Jadwal Les</span>
                        <InlineIdentity
                          name={item.student.name}
                          avatarUrl={item.student.avatarUrl}
                        />
                      </h1>
                      {item.isActive ? (
                        <ScheduleEffectiveStateBadge
                          state={item.effectiveState}
                        />
                      ) : (
                        <Badge variant="outline">Nonaktif</Badge>
                      )}
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                      <span>{dayOfWeekLabels[item.dayOfWeek] ?? "Hari"}</span>
                      <span className="text-border">·</span>
                      <span>
                        {item.startTime} – {item.endTime}
                      </span>
                      <span className="text-border">·</span>
                      <InlineIdentity
                        name={item.tutor.name}
                        avatarUrl={item.tutor.avatarUrl}
                      />
                    </p>
                  </div>

                  {canRecordAttendance || canCreateRequest ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canCreateRequest ? (
                        <Button
                          variant="outline"
                          disabled={Boolean(pendingRequest)}
                          title={
                            pendingRequest
                              ? "Masih ada permohonan menunggu pada slot ini."
                              : undefined
                          }
                          onClick={() => setCreateOpen(true)}
                        >
                          <PlusIcon data-icon="inline-start" />
                          Ajukan Permohonan
                        </Button>
                      ) : null}
                      {canRecordAttendance ? (
                        <Button onClick={() => setAttendanceOpen(true)}>
                          <ClipboardCheckIcon data-icon="inline-start" />
                          Catat Absensi
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
                <main className="min-w-0 lg:col-span-8">
                  <DetailSection
                    title="Data Siswa"
                    description="Informasi siswa dan tutor jadwal les rutin."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Nama siswa">
                        {item.student.name}
                      </DetailField>
                      <DetailField label="Jenjang / Kelas">
                        {item.student.levelName} ({item.student.gradeName})
                      </DetailField>
                      <DetailField label="Tutor">
                        {item.tutor.name}
                      </DetailField>
                      <DetailField label="Status jadwal">
                        {item.isActive ? (
                          <ScheduleEffectiveStateBadge
                            state={item.effectiveState}
                          />
                        ) : (
                          <Badge variant="outline">Nonaktif</Badge>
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
                        {item.parent.name}
                      </DetailField>
                      <DetailField label="Email">
                        {item.parent.email ? (
                          <span className="flex items-center gap-1.5">
                            <span>{item.parent.email}</span>
                            <button
                              type="button"
                              title="Salin email"
                              aria-label="Salin email"
                              onClick={() =>
                                void copyToClipboard(
                                  item.parent.email ?? "",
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
                        {item.parent.phone ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono tabular-nums">
                              {item.parent.phone}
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
                    title="Jadwal Rutin"
                    description="Slot jadwal rutin yang dijalankan setiap minggu."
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
                              {dayOfWeekLabels[item.dayOfWeek] ?? "Hari"}
                            </TableCell>
                            <TableCell className="py-3 font-mono text-[13px] text-muted-foreground tabular-nums">
                              {item.startTime} – {item.endTime}
                            </TableCell>
                            <TableCell className="min-w-40 py-3 whitespace-normal">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.subjects.length === 0 ? (
                                  <span className="text-sm text-muted-foreground">
                                    Belum ada mapel
                                  </span>
                                ) : (
                                  item.subjects.map((subject) => (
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
                    title="Penyesuaian Jadwal"
                    description="Perubahan jadwal, cuti, dan berhenti yang berlaku pada slot ini."
                  >
                    {effectivePattern?.blocked ? (
                      <p className="mb-4 rounded-md border border-amber-200/70 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                        Sesi diblokir hari ini karena{" "}
                        {effectivePattern.reason === "LEAVE"
                          ? "cuti les"
                          : "slot sudah berhenti"}
                        . Absensi tidak dapat dicatat pada tanggal blokir.
                      </p>
                    ) : effectivePattern?.adjustment ? (
                      <p className="mb-4 rounded-md border px-3 py-2 text-sm">
                        Jadwal efektif hari ini:{" "}
                        <span className="font-medium">
                          {dayOfWeekLabels[effectivePattern.dayOfWeek] ??
                            "-"}{" "}
                          {effectivePattern.startTime}–
                          {effectivePattern.endTime}
                        </span>
                      </p>
                    ) : null}
                    <ScheduleAdjustmentsTable
                      adjustments={item.adjustments}
                      emptyMessage="Belum ada penyesuaian jadwal pada slot ini."
                      onRequestLeaveChange={
                        user.role !== "ADMIN"
                          ? (adjustment) =>
                              setLeaveChangeAdjustment(adjustment)
                          : undefined
                      }
                      canRequestLeaveChange={(adjustment) =>
                        user.role !== "ADMIN" &&
                        getLeaveChangeBounds({
                          effectiveFrom: adjustment.effectiveFrom,
                          effectiveTo: adjustment.effectiveTo,
                        }).canChange
                      }
                    />
                  </DetailSection>

                  <DetailSection
                    title="Permohonan Slot Ini"
                    description="Riwayat permohonan perubahan jadwal, cuti, dan berhenti untuk slot ini."
                  >
                    {pendingRequest ? (
                      <p className="mb-4 rounded-md border border-amber-200/70 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                        Masih ada permohonan yang menunggu keputusan pada slot
                        ini. Permohonan baru dapat diajukan setelah permohonan
                        tersebut selesai.
                      </p>
                    ) : null}
                    {slotRequestsQuery.isLoading ? (
                      <Skeleton className="h-24 w-full" />
                    ) : slotRequestsQuery.isError ? (
                      <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        <span>
                          {getErrorMessage(slotRequestsQuery.error)}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void slotRequestsQuery.refetch()}
                        >
                          Coba lagi
                        </Button>
                      </div>
                    ) : slotRequests.length === 0 ? (
                      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
                        Belum ada permohonan untuk slot ini.
                      </p>
                    ) : (
                      <div className="overflow-hidden rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead className="pl-4">Jenis</TableHead>
                              <TableHead>Ringkasan</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Dibuat</TableHead>
                              <TableHead className="pr-4 text-right">
                                Aksi
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {slotRequests.map((request) => (
                              <TableRow key={request.id}>
                                <TableCell className="py-3 pl-4">
                                  <LessonRequestTypeBadge
                                    type={request.type}
                                    role={user.role}
                                  />
                                </TableCell>
                                <TableCell className="max-w-72 py-3 text-sm whitespace-normal text-muted-foreground">
                                  {formatRequestSummary(request)}
                                </TableCell>
                                <TableCell className="py-3">
                                  <LessonRequestStatusBadge
                                    status={request.status}
                                  />
                                </TableCell>
                                <TableCell className="py-3 text-sm text-muted-foreground">
                                  {formatDateTime(request.createdAt)}
                                </TableCell>
                                <TableCell className="py-3 pr-4 text-right">
                                  <Link
                                    to="/dashboard/lesson-requests/$requestId"
                                    params={{ requestId: request.id }}
                                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                                  >
                                    Lihat
                                  </Link>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </DetailSection>

                  <DetailSection
                    title="Lokasi Les"
                    description="Alamat dan titik lokasi tempat les."
                  >
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          Alamat lengkap
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {item.location.address || "-"}
                        </p>
                      </div>

                      <div>
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Titik Lokasi
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${item.location.latitude},${item.location.longitude}`}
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
                              item.location.longitude,
                              item.location.latitude,
                            ]}
                            zoom={15}
                            scrollZoom={false}
                            className="h-full w-full"
                          >
                            <MapControls position="top-right" showZoom />
                            <MapMarker
                              longitude={item.location.longitude}
                              latitude={item.location.latitude}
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
                    title="Riwayat Sesi"
                    description="Semua sesi yang tercatat untuk jadwal rutin ini."
                    withDivider={false}
                  >
                    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                      <StatItem
                        label="Total Sesi"
                        value={item.stats.totalSessions}
                      />
                      <StatItem
                        label="Terlaksana"
                        value={item.stats.completed}
                      />
                      <StatItem
                        label="Menunggu Verifikasi"
                        value={item.stats.pendingVerification}
                      />
                      <StatItem
                        label="Tidak Hadir"
                        value={item.stats.absent}
                      />
                      <StatItem
                        label="Dibatalkan"
                        value={item.stats.cancelled}
                      />
                    </div>

                    {historyQuery.isError ? (
                      <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        <span>{getErrorMessage(historyQuery.error)}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void historyQuery.refetch()}
                        >
                          Coba lagi
                        </Button>
                      </div>
                    ) : (
                      <DataTable
                        columns={columns}
                        data={historyQuery.data?.data ?? []}
                        manual
                        loading={loading}
                        features={{ pagination: true }}
                        page={page}
                        pageSize={pageSize}
                        total={historyQuery.data?.total ?? 0}
                        onPageChange={setPage}
                        onPageSizeChange={(nextSize) => {
                          setPageSize(nextSize)
                          setPage(1)
                        }}
                        getRowId={(sessionItem) => sessionItem.id}
                        onRowClick={(sessionItem) =>
                          void navigate({
                            to: "/dashboard/sessions/$sessionId",
                            params: { sessionId: sessionItem.id },
                          })
                        }
                        emptyMessage="Belum ada sesi yang tercatat untuk jadwal ini."
                      />
                    )}
                  </DetailSection>
                </main>

                <aside className="min-w-0 lg:col-span-4">
                  <div className="space-y-6 lg:sticky lg:top-20">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Informasi Jadwal
                      </h2>
                      <p className="mt-0.5 mb-6 text-[13px] text-muted-foreground">
                        Waktu perubahan terakhir dan referensi sistem.
                      </p>

                      <ol className="relative ml-2 space-y-6 border-l border-border">
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className="size-2.5 rounded-full bg-primary ring-4 ring-background" />
                          </span>
                          <p className="text-[13px] font-medium">
                            Diperbarui
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatDateTime(item.updatedAt)}
                          </p>
                        </li>
                        <li className="relative pl-5">
                          <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
                            <span className="size-2.5 rounded-full bg-primary ring-4 ring-background" />
                          </span>
                          <p className="text-[13px] font-medium">Dibuat</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatDateTime(item.createdAt)}
                          </p>
                        </li>
                      </ol>

                      <div className="mt-8 border-t border-border/80 pt-6">
                        <h2 className="text-sm font-semibold">
                          Informasi Teknis
                        </h2>
                        <p className="mt-0.5 mb-5 text-[13px] text-muted-foreground">
                          Referensi sistem untuk jadwal les ini.
                        </p>
                        <div className="space-y-4">
                          <CopyableId label="ID Slot Jadwal" value={item.id} />
                          <CopyableId
                            label="ID Jadwal"
                            value={item.scheduleId}
                          />
                          <CopyableId
                            label="ID Penugasan"
                            value={item.assignmentId}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {attendanceOpen ? (
                <AttendanceFormDialog
                  slot={item}
                  onClose={() => setAttendanceOpen(false)}
                  onCreated={() => {
                    setAttendanceOpen(false)
                    void queryClient.invalidateQueries({
                      queryKey: ["schedules", "detail", scheduleSlotId],
                    })
                    void queryClient.invalidateQueries({
                      queryKey: ["sessions"],
                    })
                  }}
                />
              ) : null}

              {createOpen ? (
                <CreateLessonRequestDialog
                  presetSlot={item}
                  role={user.role}
                  onClose={() => setCreateOpen(false)}
                  onCreated={(detail) => {
                    setCreateOpen(false)
                    void navigate({
                      to: "/dashboard/lesson-requests/$requestId",
                      params: { requestId: detail.id },
                    })
                  }}
                />
              ) : null}

              {leaveChangeAdjustment ? (
                <LeaveChangeDialog
                  scheduleSlotId={item.id}
                  studentName={item.student.name}
                  targetRequest={{
                    id: leaveChangeAdjustment.requestId,
                    effectiveFrom: leaveChangeAdjustment.effectiveFrom,
                    effectiveTo: leaveChangeAdjustment.effectiveTo,
                  }}
                  onClose={() => setLeaveChangeAdjustment(null)}
                  onCreated={(detail) => {
                    setLeaveChangeAdjustment(null)
                    void navigate({
                      to: "/dashboard/lesson-requests/$requestId",
                      params: { requestId: detail.id },
                    })
                  }}
                />
              ) : null}
            </>
          )}
        </div>
      </PageContent>
    </>
  )
}
