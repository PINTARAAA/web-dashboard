import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PencilIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import {
  RejectRegistrationDialog,
  ResubmitRegistrationDialog,
  VerifyRegistrationDialog,
} from "@/components/registrations/registration-dialogs"
import { RegistrationStatusBadge } from "@/components/registrations/registration-status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@/components/ui/map"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import {
  dayOfWeekLabels,
  registrationQuery,
  studentGenderLabels,
} from "@/lib/registrations"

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

function DetailSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function DetailCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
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
      <dt className="text-sm text-muted-foreground">{label}</dt>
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
  const hasActions = Boolean(canEdit || canVerify || canReject || canResubmit)
  const age = detail ? calculateAge(detail.student.birthDate) : null
  const whatsAppUrl = detail?.parent.phone
    ? getWhatsAppUrl(detail.parent.phone)
    : null
  const reviewedLabel =
    detail?.status === "VERIFIED"
      ? "Ditinjau & Diverifikasi"
      : detail?.status === "REJECTED"
        ? "Ditinjau & Ditolak"
        : "Ditinjau"

  return (
    <>
      <PageHeader
        items={[
          { label: "Pendaftaran Siswa", to: "/dashboard/registrations" },
          { label: detail?.student.name ?? "Detail Pendaftaran" },
        ]}
      />
      <PageContent>
        {query.isLoading ? (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-64" />
              </div>
              <Skeleton className="h-9 w-24" />
            </div>
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-8">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-64 w-full" />
              </div>
              <div className="lg:col-span-4">
                <Skeleton className="h-40 w-full" />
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
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2.5 w-fit text-muted-foreground"
                  onClick={() =>
                    void navigate({ to: "/dashboard/registrations" })
                  }
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-semibold tracking-tight">
                    {detail.student.name}
                  </h1>
                  <RegistrationStatusBadge status={detail.workflowStatus} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                {user.role === "ADMIN" && detail.status === "VERIFIED" ? (
                  <Button
                    render={
                      <Link
                        to="/dashboard/registrations/$registrationId/onboarding"
                        params={{ registrationId: detail.id }}
                      />
                    }
                  >
                    Onboarding & Jadwal
                  </Button>
                ) : null}
                {hasActions ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="outline" />}>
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
                          Edit
                        </DropdownMenuItem>
                      ) : null}
                      {canResubmit ? (
                        <DropdownMenuItem onClick={() => setAction("resubmit")}>
                          <RotateCcwIcon />
                          Ajukan ulang
                        </DropdownMenuItem>
                      ) : null}
                      {canReject ? (
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setAction("reject")}
                        >
                          <XIcon />
                          Tolak
                        </DropdownMenuItem>
                      ) : null}
                      {canVerify ? (
                        <DropdownMenuItem onClick={() => setAction("verify")}>
                          <CheckIcon />
                          Verifikasi
                        </DropdownMenuItem>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : null}
              </div>
            </div>

            {detail.status === "REJECTED" ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                <p className="font-medium">Pendaftaran ditolak</p>
                <p className="mt-1">
                  {detail.rejectionReason ??
                    "Tidak ada alasan penolakan yang tercatat."}
                </p>
                {user.role === "PARENT" ? (
                  <p className="mt-2 text-destructive/80">
                    Perbaiki data pendaftaran lalu ajukan ulang untuk ditinjau
                    kembali oleh Admin.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-10 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-8">
                <DetailCard
                  title="Data Siswa & Akademik"
                  description="Informasi identitas dan jenjang pendidikan siswa."
                >
                  <dl className="grid gap-5 sm:grid-cols-2">
                    <DetailField label="Nama siswa">
                      {detail.student.name}
                    </DetailField>
                    <DetailField label="Jenis kelamin">
                      {studentGenderLabels[detail.student.gender]}
                    </DetailField>
                    <DetailField label="Tanggal lahir">
                      {formatDateOnly(detail.student.birthDate)}
                      {age !== null ? ` (${age} tahun)` : ""}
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
                    <DetailField label="Catatan identitas" className="sm:col-span-2">
                      {detail.student.identityNotes ? (
                        detail.student.identityNotes
                      ) : (
                        <span className="font-normal text-muted-foreground">
                          — Tidak ada catatan tambahan
                        </span>
                      )}
                    </DetailField>
                  </dl>
                </DetailCard>

                <DetailCard
                  title="Data Wali Murid"
                  description="Informasi kontak wali murid yang terhubung dengan siswa."
                >
                  <dl className="grid gap-5 sm:grid-cols-2">
                    <DetailField label="Nama wali murid">
                      {detail.parent.name}
                    </DetailField>
                    <DetailField label="Email">
                      {detail.parent.email ?? (
                        <span className="font-normal text-muted-foreground">
                          —
                        </span>
                      )}
                    </DetailField>
                    <DetailField label="Nomor telepon">
                      {detail.parent.phone ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tabular-nums">
                            {detail.parent.phone}
                          </span>
                          {whatsAppUrl ? (
                            <a
                              href={whatsAppUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={buttonVariants({
                                variant: "link",
                                size: "sm",
                              })}
                            >
                              Hubungi di WhatsApp
                              <ExternalLinkIcon />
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
                </DetailCard>

                <DetailCard
                  title="Alamat & Titik Lokasi"
                  description="Lokasi tempat tinggal dan titik koordinat untuk pelaksanaan les."
                >
                  <dl className="flex flex-col gap-5">
                    <DetailField label="Alamat lengkap">
                      {detail.student.address}
                    </DetailField>
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="text-sm text-muted-foreground">
                          Titik Lokasi
                        </dt>
                        <a
                          href={`https://www.google.com/maps?q=${detail.student.latitude},${detail.student.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className={buttonVariants({
                            variant: "link",
                            size: "sm",
                          })}
                        >
                          Buka di Maps
                          <ExternalLinkIcon />
                        </a>
                      </div>
                      <dd className="mt-2 h-72 w-full overflow-hidden rounded-md border">
                        <Map
                          center={[
                            detail.student.longitude,
                            detail.student.latitude,
                          ]}
                          zoom={15}
                          className="h-full w-full"
                        >
                          <MapControls
                            position="top-right"
                            showZoom
                            showFullscreen
                          />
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
                      </dd>
                    </div>
                  </dl>
                </DetailCard>

                <DetailCard
                  title="Jadwal Les Rutin Mingguan"
                  description="Slot jadwal beserta mata pelajaran yang ditempuh pada tiap slot."
                >
                  <dl className="flex flex-col gap-5">
                    <DetailField label="Frekuensi">
                      {detail.sessionsPerWeek} sesi per minggu
                    </DetailField>
                    <div className="flex flex-col gap-3 text-sm">
                      {detail.scheduleSlots.map((slot) => (
                        <div key={slot.id} className="rounded-md border p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                            <span>{dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}</span>
                            <span className="tabular-nums">
                              {slot.startTime} – {slot.endTime}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {slot.subjects.map((subject) => (
                              <span
                                key={subject.id}
                                className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                              >
                                {subject.name}
                              </span>
                            ))}
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {slot.tutor
                              ? `Tutor: ${slot.tutor.name}`
                              : "Belum ada tutor yang diplot"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </dl>
                </DetailCard>
              </div>

              <aside className="lg:col-span-4">
                <DetailSection
                  title="Informasi Pendaftaran"
                  description="Riwayat waktu pengajuan dan verifikasi."
                >
                  <ol className="ml-1.5 flex flex-col gap-6 border-l pl-5">
                    <li className="relative">
                      <span className="absolute top-1 -left-[26px] size-2.5 rounded-full border-2 border-background bg-primary" />
                      <p className="text-sm text-muted-foreground">
                        Terakhir diperbarui
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {formatDateTime(detail.updatedAt)}
                      </p>
                    </li>
                    <li className="relative">
                      <span className="absolute top-1 -left-[26px] size-2.5 rounded-full border-2 border-background bg-primary" />
                      <p className="text-sm text-muted-foreground">
                        {reviewedLabel}
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {detail.reviewedAt
                          ? formatDateTime(detail.reviewedAt)
                          : "—"}
                      </p>
                    </li>
                    <li className="relative">
                      <span className="absolute top-1 -left-[26px] size-2.5 rounded-full border-2 border-background bg-primary" />
                      <p className="text-sm text-muted-foreground">
                        Dikirim oleh Wali Murid
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {formatDateTime(detail.submittedAt)}
                      </p>
                    </li>
                  </ol>
                </DetailSection>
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
      </PageContent>
    </>
  )
}
