import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  UserIcon,
} from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { AttendanceDialog } from "@/components/sessions/attendance-dialog"
import { ScheduleDialog } from "@/components/sessions/schedule-dialog"
import { SessionStatusBadge } from "@/components/sessions/session-status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { assignmentsQuery } from "@/lib/assignments"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { sessionQuery as lessonSessionQuery } from "@/lib/sessions"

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

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
})

function formatDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : `${dateTimeFormatter.format(date)} WIB`
}

function DetailField({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  )
}

function SessionDetailPage() {
  const { sessionId } = Route.useParams()
  const { data: authSession } = useSuspenseQuery(sessionQuery)
  const user = authSession.user
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [attendanceOpen, setAttendanceOpen] = useState(false)

  const query = useQuery(lessonSessionQuery(sessionId))
  const item = query.data
  const canManage =
    user?.role === "ADMIN" || user?.role === "TUTOR"

  const assignmentQueryResult = useQuery({
    ...assignmentsQuery({
      assignmentId: item?.assignmentId,
      limit: 1,
    }),
    enabled: Boolean(item?.assignmentId && canManage),
  })
  const assignment = assignmentQueryResult.data?.data[0]

  if (!user) {
    return null
  }

  const canReschedule =
    canManage && item?.status === "SCHEDULED"
  const canRecordAttendance =
    (user.role === "TUTOR" && item?.status === "SCHEDULED") ||
    user.role === "ADMIN"

  const subjectOptions =
    assignment?.subjects ?? item?.subjects ?? []

  return (
    <>
      <PageHeader
        items={[
          { label: "Sesi Les", to: "/dashboard/sessions" },
          { label: item ? item.studentName : "Detail Sesi" },
        ]}
      />
      <PageContent>
        {query.isLoading ? (
          <div className="flex flex-col gap-6">
            <Skeleton className="h-8 w-64" />
            <div className="grid gap-6 lg:grid-cols-12">
              <Skeleton className="h-64 w-full lg:col-span-8" />
              <Skeleton className="h-48 w-full lg:col-span-4" />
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
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2.5 w-fit text-muted-foreground"
                  render={<Link to="/dashboard/sessions" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-semibold tracking-tight">
                    Sesi Les {item.studentName}
                  </h1>
                  <SessionStatusBadge status={item.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatDateOnly(item.sessionDate)} · {item.startTime} ·{" "}
                  {item.tutorName}
                </p>
              </div>

              {canReschedule || canRecordAttendance ? (
                <div className="flex flex-wrap items-center gap-2">
                  {canReschedule ? (
                    <Button
                      variant="outline"
                      onClick={() => setScheduleOpen(true)}
                    >
                      Ubah Jadwal
                    </Button>
                  ) : null}
                  {canRecordAttendance ? (
                    <Button onClick={() => setAttendanceOpen(true)}>
                      <CheckCircle2Icon data-icon="inline-start" />
                      {item.status === "SCHEDULED"
                        ? "Catat Kehadiran"
                        : "Koreksi Kehadiran"}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {item.status !== "SCHEDULED" &&
            user.role === "TUTOR" ? (
              <div className="rounded-md border px-4 py-3 text-sm text-muted-foreground">
                Sesi ini sudah tercatat. Perubahan status hanya dapat dilakukan
                oleh Admin.
              </div>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-8">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CalendarClockIcon className="size-4" />
                      Detail Sesi
                    </CardTitle>
                    <CardDescription>
                      Informasi jadwal dan peserta sesi les.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-5 sm:grid-cols-2">
                      <DetailField label="Tanggal sesi">
                        {formatDateOnly(item.sessionDate)}
                      </DetailField>
                      <DetailField label="Jam mulai">
                        {item.startTime}
                      </DetailField>
                      <DetailField label="Siswa">
                        {item.studentName}
                      </DetailField>
                      <DetailField label="Tutor">
                        {item.tutorName}
                      </DetailField>
                      <DetailField label="Status">
                        <SessionStatusBadge status={item.status} />
                      </DetailField>
                      <DetailField label="Mata pelajaran">
                        {item.subjects
                          .map((subject) => subject.name)
                          .join(", ")}
                      </DetailField>
                    </dl>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserIcon className="size-4" />
                      Absensi & Tarif
                    </CardTitle>
                    <CardDescription>
                      Snapshot tarif dan honor ditentukan saat sesi tercatat
                      terlaksana.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {item.status === "COMPLETED" ? (
                      <dl className="grid gap-5 sm:grid-cols-2">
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
                      <p className="text-sm text-muted-foreground">
                        Sesi belum tercatat terlaksana sehingga belum memiliki
                        tagihan maupun honor.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <aside className="lg:col-span-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Informasi Pencatatan</CardTitle>
                    <CardDescription>
                      Waktu perubahan terakhir data sesi.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <dl className="flex flex-col gap-5">
                      <DetailField label="Dibuat">
                        {formatDateTime(item.createdAt)}
                      </DetailField>
                      <DetailField label="Diperbarui">
                        {formatDateTime(item.updatedAt)}
                      </DetailField>
                      <DetailField label="ID Penugasan">
                        <span className="break-all font-normal text-muted-foreground">
                          {item.assignmentId}
                        </span>
                      </DetailField>
                    </dl>
                  </CardContent>
                </Card>
              </aside>
            </div>

            {scheduleOpen ? (
              <ScheduleDialog
                session={item}
                subjects={subjectOptions}
                onClose={() => setScheduleOpen(false)}
              />
            ) : null}
            {attendanceOpen ? (
              <AttendanceDialog
                session={item}
                role={user.role}
                onClose={() => setAttendanceOpen(false)}
              />
            ) : null}
          </>
        )}
      </PageContent>
    </>
  )
}
