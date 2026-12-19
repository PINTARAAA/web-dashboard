import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyIcon,
  StarIcon,
} from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { AttendanceDialog } from "@/components/sessions/attendance-dialog"
import { SessionPhoto } from "@/components/sessions/session-photo"
import { SessionRatingDialog } from "@/components/sessions/session-rating-dialog"
import { SessionRatingStars } from "@/components/sessions/session-rating-input"
import { SessionStatusBadge } from "@/components/sessions/session-status-badge"
import { VerifySessionDialog } from "@/components/sessions/verify-session-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import {
  SESSION_RATING_WINDOW_MS,
  sessionQuery as lessonSessionQuery,
} from "@/lib/sessions"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/sessions/$sessionId"
)({
  component: SessionDetailPage,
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

function isWithinRatingWindow(value: string | null) {
  if (!value) {
    return false
  }
  const time = new Date(value).getTime()
  return (
    !Number.isNaN(time) && Date.now() - time <= SESSION_RATING_WINDOW_MS
  )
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
          onClick={() =>
            void copyToClipboard(value, `${label} berhasil disalin.`)
          }
          className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <CopyIcon className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

function TimelineItem({
  active,
  title,
  detail,
}: {
  active: boolean
  title: string
  detail: string
}) {
  return (
    <li className="relative pl-5">
      <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
        <span
          className={
            active
              ? "size-2.5 rounded-full bg-emerald-500 ring-4 ring-background"
              : "size-3 rounded-full border-2 border-dashed border-amber-500 bg-background ring-4 ring-background"
          }
        />
      </span>
      <p className="text-[13px] font-medium">{title}</p>
      <p
        className={
          active
            ? "mt-0.5 font-mono text-xs text-muted-foreground tabular-nums"
            : "mt-0.5 text-xs font-medium text-amber-700 dark:text-amber-400"
        }
      >
        {detail}
      </p>
    </li>
  )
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

function SessionDetailPage() {
  const { sessionId } = Route.useParams()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false)
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false)

  const query = useQuery(lessonSessionQuery(sessionId))
  const item = query.data

  if (!user) {
    return null
  }

  const canVerify =
    item?.status === "PENDING_VERIFICATION" &&
    user.role === "PARENT" &&
    !item.parentVerifiedAt

  const canAddRating =
    user.role === "PARENT" &&
    Boolean(item?.parentVerifiedAt) &&
    item?.parentRating === null &&
    isWithinRatingWindow(item?.parentVerifiedAt ?? null)

  const canEditRating =
    user.role === "PARENT" &&
    item?.parentRating !== null &&
    item?.parentRating !== undefined &&
    item?.parentRatingEditCount === 0 &&
    isWithinRatingWindow(item?.parentRatedAt ?? null)

  const canCorrectAttendance =
    user.role === "ADMIN" && item !== undefined
  const isCompleted = item?.status === "COMPLETED"

  return (
    <>
      <PageHeader
        items={[
          { label: "Sesi Les", to: "/dashboard/sessions" },
          { label: item ? item.studentName : "Detail Sesi" },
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
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-72 w-full" />
                  <Skeleton className="h-40 w-full" />
                </div>
                <div className="flex flex-col gap-6 lg:col-span-4">
                  <Skeleton className="h-64 w-full" />
                </div>
              </div>
            </div>
          ) : query.isError || !item ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>
                  {query.isError
                    ? getErrorMessage(query.error)
                    : "Sesi les tidak ditemukan."}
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
                  render={<Link to="/dashboard/sessions" />}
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
                  render={<Link to="/dashboard/sessions" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
                        <span>Sesi Les</span>
                        <InlineIdentity
                          name={item.studentName}
                          avatarUrl={item.studentAvatarUrl}
                        />
                      </h1>
                      <SessionStatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                      <span>{formatDateOnly(item.sessionDate)}</span>
                      <span className="text-border">·</span>
                      <span>
                        {item.startTime}
                        {item.endTime ? `–${item.endTime}` : ""}
                      </span>
                      <span className="text-border">·</span>
                      <InlineIdentity
                        name={item.tutorName}
                        avatarUrl={item.tutorAvatarUrl}
                      />
                    </p>
                  </div>

                  {canVerify ||
                  canAddRating ||
                  canEditRating ||
                  canCorrectAttendance ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canVerify ? (
                        <Button onClick={() => setVerifyDialogOpen(true)}>
                          <CheckCircle2Icon data-icon="inline-start" />
                          Verifikasi Sesi
                        </Button>
                      ) : null}
                      {canAddRating ? (
                        <Button onClick={() => setRatingDialogOpen(true)}>
                          <StarIcon data-icon="inline-start" />
                          Beri rating
                        </Button>
                      ) : null}
                      {canEditRating ? (
                        <Button
                          variant="outline"
                          onClick={() => setRatingDialogOpen(true)}
                        >
                          Ubah rating
                        </Button>
                      ) : null}
                      {canCorrectAttendance ? (
                        <Button
                          variant="outline"
                          onClick={() => setAttendanceOpen(true)}
                        >
                          Koreksi Kehadiran
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
                <main className="min-w-0 lg:col-span-8">
                  <DetailSection
                    title="Detail Sesi"
                    description="Informasi jadwal, peserta, dan status sesi les."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Tanggal sesi">
                        {formatDateOnly(item.sessionDate)}
                      </DetailField>
                      <DetailField label="Jam">
                        {item.startTime}
                        {item.endTime ? ` – ${item.endTime}` : ""}
                      </DetailField>
                      <DetailField label="Siswa">
                        <IdentityCell
                          name={item.studentName}
                          avatarUrl={item.studentAvatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Tutor">
                        <IdentityCell
                          name={item.tutorName}
                          avatarUrl={item.tutorAvatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Status">
                        <SessionStatusBadge status={item.status} />
                      </DetailField>
                      {item.scheduleAdjustmentId ? (
                        <DetailField label="Penyesuaian jadwal">
                          Sesi mengikuti penyesuaian jadwal pada slot ini.
                        </DetailField>
                      ) : null}
                      <DetailField label="Mata pelajaran">
                        {item.subjects.length === 0 ? (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.subjects.map((subject) => (
                              <Badge
                                key={subject.id}
                                variant="secondary"
                                className="rounded-full border border-border/70 px-2.5 text-xs font-medium"
                              >
                                {subject.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </DetailField>
                    </dl>
                  </DetailSection>

                  <DetailSection
                    title="Materi & Dokumentasi"
                    description="Materi yang dibahas dan foto dokumentasi sesi."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5">
                      <DetailField label="Materi">
                        {item.material ? (
                          <span className="whitespace-pre-wrap font-normal">
                            {item.material}
                          </span>
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        )}
                      </DetailField>
                    </dl>
                    <div className="mt-5">
                      <p className="mb-2 text-xs font-medium text-muted-foreground">
                        Foto dokumentasi
                      </p>
                      {item.hasPhoto ? (
                        <SessionPhoto sessionId={item.id} />
                      ) : (
                        <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
                          Sesi ini belum memiliki foto dokumentasi.
                        </p>
                      )}
                    </div>
                  </DetailSection>

                  <DetailSection
                    title="Verifikasi & Tarif"
                    description="Sesi terlaksana setelah diverifikasi Wali. Snapshot tarif mengikuti tanggal sesi."
                    withDivider={false}
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Verifikasi Wali">
                        {item.parentVerifiedAt
                          ? formatDateTime(item.parentVerifiedAt)
                          : "Belum diverifikasi"}
                      </DetailField>
                      <DetailField label="Rating Wali">
                        {item.parentRating !== null ? (
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <SessionRatingStars value={item.parentRating} />
                              <span className="text-xs font-normal text-muted-foreground">
                                {item.parentRating}/5
                              </span>
                            </div>
                            {item.parentRatingComment ? (
                              <p className="whitespace-pre-wrap font-normal">
                                {item.parentRatingComment}
                              </p>
                            ) : (
                              <p className="text-xs font-normal text-muted-foreground">
                                Tanpa pesan.
                              </p>
                            )}
                            <p className="text-xs font-normal text-muted-foreground">
                              Dinilai{" "}
                              {item.parentRatedAt
                                ? formatDateTime(item.parentRatedAt)
                                : "-"}
                              {item.parentRatingEditCount > 0 &&
                              item.parentRatingUpdatedAt
                                ? ` · Diubah ${formatDateTime(item.parentRatingUpdatedAt)}`
                                : ""}
                            </p>
                            {user.role === "PARENT" && !canEditRating ? (
                              <p className="text-xs font-normal text-muted-foreground">
                                {item.parentRatingEditCount > 0
                                  ? "Rating sudah diubah satu kali."
                                  : "Batas waktu edit rating telah lewat."}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-normal text-muted-foreground">
                              Belum ada rating
                            </span>
                            {user.role === "PARENT" &&
                            item.parentVerifiedAt &&
                            !canAddRating ? (
                              <span className="text-xs font-normal text-muted-foreground">
                                Batas waktu pengisian rating telah lewat.
                              </span>
                            ) : null}
                          </div>
                        )}
                      </DetailField>
                    </dl>

                    {isCompleted ? (
                      <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 border-t border-border/80 pt-5 sm:grid-cols-2">
                        <DetailField label="Durasi">
                          {item.sessionDurationMinutes !== null
                            ? `${item.sessionDurationMinutes} menit`
                            : "-"}
                        </DetailField>
                        {user.role !== "TUTOR" ? (
                          <DetailField label="Tagihan Wali Murid">
                            {item.pricePerSession !== null
                              ? formatRupiah(item.pricePerSession)
                              : "-"}
                          </DetailField>
                        ) : null}
                        {user.role !== "PARENT" ? (
                          <DetailField label="Honor Tutor">
                            {item.tutorFee !== null
                              ? formatRupiah(item.tutorFee)
                              : "-"}
                          </DetailField>
                        ) : null}
                        {user.role === "ADMIN" ? (
                          <DetailField label="Fee Lembaga">
                            {item.institutionFee !== null
                              ? formatRupiah(item.institutionFee)
                              : "-"}
                          </DetailField>
                        ) : null}
                        <DetailField label="Dicatat pada">
                          {item.recordedAt
                            ? formatDateTime(item.recordedAt)
                            : "-"}
                        </DetailField>
                      </dl>
                    ) : (
                      <p className="mt-6 border-t border-border/80 pt-5 text-sm text-muted-foreground">
                        {item.status === "PENDING_VERIFICATION"
                          ? "Belum memiliki tagihan maupun honor karena menunggu verifikasi Wali."
                          : "Sesi tidak ditagihkan dan tidak menghasilkan honor."}
                      </p>
                    )}
                  </DetailSection>
                </main>

                <aside className="min-w-0 lg:col-span-4">
                  <div className="space-y-6 lg:sticky lg:top-20">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Informasi Sesi
                      </h2>
                      <p className="mt-0.5 mb-6 text-[13px] text-muted-foreground">
                        Waktu pencatatan, verifikasi, dan pembaruan data.
                      </p>

                      <ol className="relative ml-2 space-y-6 border-l border-border">
                        <TimelineItem
                          active={Boolean(item.recordedAt)}
                          title="Dicatat"
                          detail={
                            item.recordedAt
                              ? formatDateTime(item.recordedAt)
                              : "Belum dicatat"
                          }
                        />
                        <TimelineItem
                          active={Boolean(item.parentVerifiedAt)}
                          title="Verifikasi Wali"
                          detail={
                            item.parentVerifiedAt
                              ? formatDateTime(item.parentVerifiedAt)
                              : "Menunggu verifikasi Wali"
                          }
                        />
                        <TimelineItem
                          active
                          title="Diperbarui"
                          detail={formatDateTime(item.updatedAt)}
                        />
                      </ol>

                      <div className="mt-6 space-y-4 border-t border-border/80 pt-5">
                        <CopyableId label="ID Sesi" value={item.id} />
                        <CopyableId
                          label="ID Penugasan"
                          value={item.assignmentId}
                        />
                        {item.scheduleSlotId ? (
                          <CopyableId
                            label="ID Slot Jadwal"
                            value={item.scheduleSlotId}
                          />
                        ) : null}
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {attendanceOpen ? (
                <AttendanceDialog
                  session={item}
                  onClose={() => setAttendanceOpen(false)}
                />
              ) : null}
              {verifyDialogOpen ? (
                <VerifySessionDialog
                  session={item}
                  onClose={() => setVerifyDialogOpen(false)}
                />
              ) : null}
              {ratingDialogOpen ? (
                <SessionRatingDialog
                  session={item}
                  onClose={() => setRatingDialogOpen(false)}
                />
              ) : null}
            </>
          )}
        </div>
      </PageContent>
    </>
  )
}
