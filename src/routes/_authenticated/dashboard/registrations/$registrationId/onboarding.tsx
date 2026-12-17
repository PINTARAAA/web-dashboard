import { useMemo, useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  MapPinIcon,
  SendIcon,
  UsersIcon,
} from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { OfferDialog } from "@/components/matching/offer-dialog"
import { AssignmentSchedulePanel } from "@/components/onboarding/assignment-schedule-panel"
import { OfferStatusBadge } from "@/components/offers/offer-status-badge"
import { RegistrationStatusBadge } from "@/components/registrations/registration-status-badge"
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
import { getErrorMessage } from "@/lib/http"
import { candidatesQuery, offersQuery, type Candidate } from "@/lib/offers"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels, registrationQuery } from "@/lib/registrations"
import {
  matchingSearchSchema,
  type MatchingSearch,
} from "@/lib/search"

export const Route = createFileRoute(
  "/_authenticated/dashboard/registrations/$registrationId/onboarding"
)({
  validateSearch: matchingSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (session.user?.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: OnboardingPage,
})

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
})

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : `${dateTimeFormatter.format(date)} WIB`
}

function OnboardingPage() {
  const { registrationId } = Route.useParams()
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [offerTarget, setOfferTarget] = useState<{
    slotId: string
    candidate: Candidate
  } | null>(null)

  const registrationQueryResult = useQuery(registrationQuery(registrationId))
  const registration = registrationQueryResult.data
  const isVerified = registration?.status === "VERIFIED"

  const offersQueryResult = useQuery(
    offersQuery({ registrationId, limit: 100 })
  )
  const assignmentsQueryResult = useQuery(
    assignmentsQuery({ registrationId, limit: 100 })
  )

  const activeSlotId = selectedSlotId ?? registration?.scheduleSlots[0]?.id ?? null
  const candidatesQueryResult = useQuery({
    ...candidatesQuery(registrationId, activeSlotId ?? "", {
      maxDistanceKm: routeSearch.maxDistanceKm,
      limit: 100,
    }),
    enabled: isVerified && Boolean(activeSlotId),
  })

  const offers = useMemo(
    () => offersQueryResult.data?.data ?? [],
    [offersQueryResult.data]
  )
  const assignments = assignmentsQueryResult.data?.data ?? []
  const candidates = candidatesQueryResult.data?.data ?? []

  const offersBySlot = useMemo(() => {
    const map = new Map<string, typeof offers>()
    for (const offer of offers) {
      const list = map.get(offer.registrationSlotId) ?? []
      list.push(offer)
      map.set(offer.registrationSlotId, list)
    }
    return map
  }, [offers])

  function applyDistanceFilter(value: string) {
    const trimmed = value.trim()
    const parsed = trimmed === "" ? undefined : Number(trimmed)
    void navigate({
      search: (previous): MatchingSearch => ({
        ...previous,
        maxDistanceKm:
          parsed !== undefined && Number.isFinite(parsed) && parsed >= 0
            ? parsed
            : undefined,
      }),
      replace: true,
    })
  }

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Pendaftaran Siswa", to: "/dashboard/registrations" },
          {
            label: registration?.student.name ?? "Detail Pendaftaran",
          },
          { label: "Onboarding Siswa" },
        ]}
      />
      <PageContent>
        {registrationQueryResult.isLoading ? (
          <div className="flex flex-col gap-6">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : registrationQueryResult.isError || !registration ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              <span>
                {registrationQueryResult.isError
                  ? getErrorMessage(registrationQueryResult.error)
                  : "Pendaftaran tidak ditemukan."}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void registrationQueryResult.refetch()}
              >
                Coba lagi
              </Button>
            </div>
            <Button
              variant="outline"
              render={<Link to="/dashboard/registrations" />}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Kembali ke daftar
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <Button
                variant="ghost"
                size="sm"
                className="-ml-2.5 w-fit text-muted-foreground"
                render={
                  <Link
                    to="/dashboard/registrations/$registrationId"
                    params={{ registrationId }}
                  />
                }
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Kembali ke detail pendaftaran
              </Button>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight">
                  Onboarding Siswa — {registration.student.name}
                </h1>
                <RegistrationStatusBadge status={registration.workflowStatus} />
              </div>
              <p className="text-sm text-muted-foreground">
                {registration.student.grade.levelName} ·{" "}
                {registration.student.grade.name} ·{" "}
                {registration.sessionsPerWeek} sesi/minggu
              </p>
            </div>

            {!isVerified ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                <span>
                  Onboarding tutor hanya tersedia untuk pendaftaran berstatus
                  Terverifikasi. Selesaikan verifikasi terlebih dahulu.
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  render={
                    <Link
                      to="/dashboard/registrations/$registrationId"
                      params={{ registrationId }}
                    />
                  }
                >
                  Buka detail pendaftaran
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <UsersIcon className="size-4" />
                        Kebutuhan Siswa
                      </CardTitle>
                      <CardDescription>
                        Slot jadwal mingguan yang diplot satu per satu ke tutor.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 text-sm">
                      {registration.scheduleSlots.map((slot) => (
                        <div key={slot.id} className="rounded-md border p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                            <span>{dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}</span>
                            <span className="tabular-nums">
                              {slot.startTime} – {slot.endTime}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {slot.subjects.map((subject) => (
                              <span
                                key={subject.id}
                                className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                              >
                                {subject.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                      <div className="flex items-start gap-2">
                        <MapPinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                        <span className="font-medium">
                          {registration.student.address}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CalendarClockIcon className="size-4" />
                        Plotting Slot
                      </CardTitle>
                      <CardDescription>
                        Pilih slot untuk melihat kandidat tutor dan mengirim tawaran.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 text-sm">
                      {registration.scheduleSlots.map((slot) => {
                        const slotOffers = offersBySlot.get(slot.id) ?? []
                        const accepted = slotOffers.find(
                          (offer) => offer.status === "ACCEPTED"
                        )
                        const pending = slotOffers.find(
                          (offer) => offer.status === "PENDING"
                        )
                        const rejected = slotOffers.some(
                          (offer) => offer.status === "REJECTED"
                        )
                        const status = accepted
                          ? "Aktif"
                          : pending
                            ? "Menunggu tutor"
                            : rejected
                              ? "Ditolak"
                              : "Belum diplot"
                        return (
                          <div
                            key={slot.id}
                            className={
                              activeSlotId === slot.id
                                ? "rounded-md border border-primary/40 bg-primary/5 p-3"
                                : "rounded-md border p-3"
                            }
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium">
                                {dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}{" "}
                                {slot.startTime} – {slot.endTime}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {status}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-muted-foreground">
                                {accepted?.tutorName ?? pending?.tutorName ?? "Belum ada tutor"}
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedSlotId(slot.id)}
                              >
                                {status === "Belum diplot" || status === "Ditolak"
                                  ? "Pilih tutor"
                                  : "Lihat kandidat"}
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </CardContent>
                  </Card>
                </div>

                {activeSlotId ? (
                  <section className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">
                          Kandidat Tutor per Slot
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Diurutkan berdasarkan kecocokan mapel slot,
                          ketersediaan, jarak, lalu nama.
                        </p>
                      </div>
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        placeholder="Jarak maksimal (km)"
                        className="h-9 w-44 rounded-md border px-3 text-sm"
                        defaultValue={routeSearch.maxDistanceKm ?? ""}
                        onBlur={(event) => applyDistanceFilter(event.target.value)}
                      />
                    </div>

                    {candidatesQueryResult.isLoading ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        {Array.from({ length: 4 }).map((_, index) => (
                          <Skeleton key={index} className="h-40 w-full" />
                        ))}
                      </div>
                    ) : candidatesQueryResult.isError ? (
                      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        {getErrorMessage(candidatesQueryResult.error)}
                      </div>
                    ) : candidates.length === 0 ? (
                      <div className="rounded-md border px-4 py-8 text-center text-sm text-muted-foreground">
                        Tidak ada tutor aktif yang cocok dengan filter saat ini.
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
                        {candidates.map((candidate) => {
                          const slotOffers = offersBySlot.get(activeSlotId) ?? []
                          const alreadyOffered = slotOffers.some(
                            (offer) => offer.tutorId === candidate.tutorId
                          )
                          const slotActive = slotOffers.some(
                            (offer) => offer.status === "ACCEPTED"
                          )
                          return (
                            <Card key={candidate.tutorId}>
                              <CardHeader>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <CardTitle>{candidate.name}</CardTitle>
                                    <CardDescription className="mt-1">
                                      {candidate.distanceKm !== null
                                        ? `${candidate.distanceKm.toLocaleString("id-ID")} km dari lokasi siswa`
                                        : "Lokasi tutor belum diisi"}
                                    </CardDescription>
                                  </div>
                                  <Button
                                    size="sm"
                                    disabled={alreadyOffered || slotActive}
                                    onClick={() =>
                                      setOfferTarget({
                                        slotId: activeSlotId,
                                        candidate,
                                      })
                                    }
                                  >
                                    <SendIcon data-icon="inline-start" />
                                    {alreadyOffered
                                      ? "Sudah ditawarkan"
                                      : "Kirim tawaran"}
                                  </Button>
                                </div>
                              </CardHeader>
                              <CardContent className="flex flex-col gap-3 text-sm">
                                <div className="flex flex-wrap gap-1.5">
                                  {candidate.matchedSubjects.length > 0 ? (
                                    candidate.matchedSubjects.map((subject) => (
                                      <span
                                        key={subject.subjectId}
                                        className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                                      >
                                        {subject.name}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-muted-foreground">
                                      Tidak ada mapel cocok
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={
                                    candidate.isAvailableForSlot
                                      ? "w-fit rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700"
                                      : "w-fit rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700"
                                  }
                                >
                                  {candidate.isAvailableForSlot
                                    ? "Tersedia pada slot ini"
                                    : "Tidak tersedia pada slot ini"}
                                </span>
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    )}
                  </section>
                ) : null}

                <section className="flex flex-col gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Riwayat Tawaran</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Tawaran yang pernah dikirim untuk tiap slot pendaftaran.
                    </p>
                  </div>
                  {offersQueryResult.isLoading ? (
                    <Skeleton className="h-24 w-full" />
                  ) : offers.length === 0 ? (
                    <div className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
                      Belum ada tawaran yang dikirim.
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-md border">
                      <ul className="divide-y">
                        {offers.map((offer) => (
                          <li
                            key={offer.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                          >
                            <div className="flex flex-col gap-1">
                              <Link
                                to="/dashboard/offers/$offerId"
                                params={{ offerId: offer.id }}
                                className="font-medium underline-offset-4 hover:underline"
                              >
                                {offer.tutorName}
                              </Link>
                              <span className="text-xs text-muted-foreground">
                                Slot {offer.registrationSlotId} · Ditawarkan{" "}
                                {formatDateTime(offer.createdAt)}
                              </span>
                            </div>
                            <OfferStatusBadge status={offer.status} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>

                <section className="flex flex-col gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      Penugasan & Jadwal Rutin
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Jadwal rutin berasal dari slot pendaftaran yang tawaran
                      tutornya diterima. Sesi les baru dibuat saat absensi.
                    </p>
                  </div>
                  {assignmentsQueryResult.isLoading ? (
                    <Skeleton className="h-48 w-full" />
                  ) : assignmentsQueryResult.isError ? (
                    <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                      {getErrorMessage(assignmentsQueryResult.error)}
                    </div>
                  ) : assignments.length === 0 ? (
                    <div className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
                      Belum ada tutor yang ditugaskan. Kirim tawaran dan tunggu
                      tutor menerimanya.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {assignments.map((assignment) => (
                        <AssignmentSchedulePanel
                          key={assignment.id}
                          assignment={assignment}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {offerTarget ? (
              <OfferDialog
                registrationId={registrationId}
                slotId={offerTarget.slotId}
                candidate={{
                  tutorId: offerTarget.candidate.tutorId,
                  name: offerTarget.candidate.name,
                }}
                onClose={() => setOfferTarget(null)}
              />
            ) : null}
          </>
        )}
      </PageContent>
    </>
  )
}
