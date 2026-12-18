import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  FileTextIcon,
  ImageIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { AttendanceDialog } from "@/components/sessions/attendance-dialog"
import { SessionPhoto } from "@/components/sessions/session-photo"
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
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import {
  sessionQuery as lessonSessionQuery,
  verifySession,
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
  const queryClient = useQueryClient()
  const { data: authSession } = useQuery(sessionQuery)
  const user = authSession?.user
  const [attendanceOpen, setAttendanceOpen] = useState(false)

  const query = useQuery(lessonSessionQuery(sessionId))
  const item = query.data

  const verifyMutation = useMutation({
    mutationFn: () => verifySession(sessionId),
    onSuccess: (updated) => {
      toast.success(
        updated.status === "COMPLETED"
          ? "Sesi terverifikasi dan tercatat terlaksana."
          : "Verifikasi Anda tersimpan. Menunggu verifikasi pihak lain."
      )
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
      void queryClient.invalidateQueries({
        queryKey: ["sessions", "detail", sessionId],
      })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  if (!user) {
    return null
  }

  const canVerify =
    item?.status === "PENDING_VERIFICATION" &&
    ((user.role === "TUTOR" &&
      item.tutorId === user.id &&
      !item.tutorVerifiedAt) ||
      (user.role === "PARENT" && !item.parentVerifiedAt))

  const canCorrectAttendance =
    user.role === "ADMIN" && item !== undefined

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
                  {formatDateOnly(item.sessionDate)} · {item.startTime}
                  {item.endTime ? `–${item.endTime}` : ""} · {item.tutorName}
                </p>
              </div>

              {canVerify || canCorrectAttendance ? (
                <div className="flex flex-wrap items-center gap-2">
                  {canVerify ? (
                    <Button
                      disabled={verifyMutation.isPending}
                      onClick={() => verifyMutation.mutate()}
                    >
                      <CheckCircle2Icon data-icon="inline-start" />
                      {verifyMutation.isPending
                        ? "Memverifikasi..."
                        : "Verifikasi Sesi"}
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

            {item.status === "PENDING_VERIFICATION" ? (
              <div className="rounded-md border px-4 py-3 text-sm text-muted-foreground">
                Sesi menunggu verifikasi Tutor dan Wali. Sesi baru dihitung
                sebagai terlaksana setelah kedua pihak memverifikasi.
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
                      <DetailField label="Jam">
                        {item.startTime}
                        {item.endTime ? ` – ${item.endTime}` : ""}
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
                        {item.subjects.length > 0
                          ? item.subjects
                              .map((subject) => subject.name)
                              .join(", ")
                          : "-"}
                      </DetailField>
                    </dl>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileTextIcon className="size-4" />
                      Materi & Dokumentasi
                    </CardTitle>
                    <CardDescription>
                      Materi yang dibahas dan foto dokumentasi sesi.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <dl className="mb-5">
                      <DetailField label="Materi">
                        {item.material ? (
                          <span className="whitespace-pre-wrap font-normal">
                            {item.material}
                          </span>
                        ) : (
                          "-"
                        )}
                      </DetailField>
                    </dl>
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <ImageIcon className="size-4" />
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
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheckIcon className="size-4" />
                      Verifikasi & Tarif
                    </CardTitle>
                    <CardDescription>
                      Sesi terlaksana setelah diverifikasi Tutor dan Wali.
                      Snapshot tarif mengikuti tanggal sesi.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-5">
                    <dl className="grid gap-5 sm:grid-cols-2">
                      <DetailField label="Verifikasi Tutor">
                        {item.tutorVerifiedAt
                          ? formatDateTime(item.tutorVerifiedAt)
                          : "Belum diverifikasi"}
                      </DetailField>
                      <DetailField label="Verifikasi Wali">
                        {item.parentVerifiedAt
                          ? formatDateTime(item.parentVerifiedAt)
                          : "Belum diverifikasi"}
                      </DetailField>
                    </dl>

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
                        {item.status === "PENDING_VERIFICATION"
                          ? "Belum memiliki tagihan maupun honor karena menunggu verifikasi kedua pihak."
                          : "Sesi tidak ditagihkan dan tidak menghasilkan honor."}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <aside className="lg:col-span-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserIcon className="size-4" />
                      Informasi Pencatatan
                    </CardTitle>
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

            {attendanceOpen ? (
              <AttendanceDialog
                session={item}
                onClose={() => setAttendanceOpen(false)}
              />
            ) : null}
          </>
        )}
      </PageContent>
    </>
  )
}
