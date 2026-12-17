import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CalendarIcon,
  ExternalLinkIcon,
  MapPinIcon,
  UserIcon,
} from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { OfferResponseDialog } from "@/components/offers/offer-response-dialog"
import { OfferStatusBadge } from "@/components/offers/offer-status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@/components/ui/map"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { offerQuery } from "@/lib/offers"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels } from "@/lib/registrations"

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

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : dateTimeFormatter.format(date)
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

function OfferDetailPage() {
  const { offerId } = Route.useParams()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [responseAction, setResponseAction] = useState<
    "accept" | "reject" | null
  >(null)

  const query = useQuery(offerQuery(offerId))
  const offer = query.data

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Tawaran Les", to: "/dashboard/offers" },
          { label: offer?.studentName ?? "Detail Tawaran" },
        ]}
      />
      <PageContent>
        {query.isLoading ? (
          <div className="flex flex-col gap-6">
            <Skeleton className="h-8 w-64" />
            <div className="grid gap-6 lg:grid-cols-12">
              <Skeleton className="h-72 w-full lg:col-span-8" />
              <Skeleton className="h-48 w-full lg:col-span-4" />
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
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2.5 w-fit text-muted-foreground"
                  render={<Link to="/dashboard/offers" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-semibold tracking-tight">
                    Tawaran untuk {offer.studentName}
                  </h1>
                  <OfferStatusBadge status={offer.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  Tutor: {offer.tutorName}
                </p>
              </div>
              {user.role === "TUTOR" && offer.status === "PENDING" ? (
                <div className="flex items-center gap-2">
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
            </div>

            {offer.status === "ACCEPTED" && offer.assignmentId ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
                <span>
                  Tawaran diterima. Siswa sudah ditugaskan kepada tutor ini.
                </span>
                <Button
                  size="sm"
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
                  {user.role === "ADMIN"
                    ? "Buka Onboarding & Jadwal"
                    : "Lihat Sesi Les"}
                </Button>
              </div>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-8">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserIcon className="size-4" />
                      Data Siswa
                    </CardTitle>
                    <CardDescription>
                      Informasi siswa yang akan diajar.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-5 sm:grid-cols-2">
                      <DetailField label="Nama siswa">
                        {offer.student.name}
                      </DetailField>
                      <DetailField label="Jenjang / Kelas">
                        {offer.student.levelName} ({offer.student.gradeName})
                      </DetailField>
                      <DetailField label="Tutor">
                        {offer.tutorName}
                      </DetailField>
                      <DetailField label="Status tawaran">
                        <OfferStatusBadge status={offer.status} />
                      </DetailField>
                    </dl>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Kebutuhan Les</CardTitle>
                    <CardDescription>
                      Slot jadwal rutin yang ditawarkan kepada tutor.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-5">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <CalendarIcon className="size-4" />
                        Jadwal slot
                      </p>
                      <div className="mt-1.5 flex flex-col gap-2 text-sm font-medium">
                        <span className="tabular-nums">
                          {dayOfWeekLabels[offer.scheduleSlot.dayOfWeek] ?? "Hari"}{" "}
                          {offer.scheduleSlot.startTime} – {offer.scheduleSlot.endTime}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {offer.scheduleSlot.subjects.map((subject) => (
                            <span
                              key={subject.id}
                              className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                            >
                              {subject.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPinIcon className="size-4" />
                      Lokasi Les
                    </CardTitle>
                    <CardDescription>
                      Alamat dan titik lokasi tempat les.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">
                        {offer.location.address}
                      </p>
                      <a
                        href={`https://www.google.com/maps?q=${offer.location.latitude},${offer.location.longitude}`}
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
                    <div className="h-72 w-full overflow-hidden rounded-md border">
                      <Map
                        center={[
                          offer.location.longitude,
                          offer.location.latitude,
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
                  </CardContent>
                </Card>
              </div>

              <aside className="lg:col-span-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Informasi Tawaran</CardTitle>
                    <CardDescription>
                      Waktu pengiriman dan respons tawaran.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <dl className="flex flex-col gap-5">
                      <DetailField label="Ditawarkan">
                        {formatDateTime(offer.createdAt)}
                      </DetailField>
                      <DetailField label="Direspons">
                        {offer.respondedAt
                          ? formatDateTime(offer.respondedAt)
                          : "Belum direspons"}
                      </DetailField>
                      <DetailField label="ID Tawaran">
                        <span className="break-all font-normal text-muted-foreground">
                          {offer.id}
                        </span>
                      </DetailField>
                      {offer.assignmentId ? (
                        <DetailField label="ID Penugasan">
                          <span className="break-all font-normal text-muted-foreground">
                            {offer.assignmentId}
                          </span>
                        </DetailField>
                      ) : null}
                    </dl>
                  </CardContent>
                </Card>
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
      </PageContent>
    </>
  )
}
