import { InlineIdentity } from "@/components/identity-cell"
import { useMemo, useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import { ArrowLeftIcon, MapPinIcon } from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { OfferDialog } from "@/components/matching/offer-dialog"
import { AssignmentScheduleTable } from "@/components/onboarding/assignment-schedule-table"
import { CandidateList } from "@/components/onboarding/candidate-list"
import { OfferHistory } from "@/components/onboarding/offer-history"
import { SlotScheduleList } from "@/components/onboarding/slot-schedule-list"
import { RegistrationStatusBadge } from "@/components/registrations/registration-status-badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { assignmentsQuery } from "@/lib/assignments"
import { getErrorMessage } from "@/lib/http"
import { candidatesQuery, offersQuery, type Candidate } from "@/lib/offers"
import { sessionQuery } from "@/lib/queries"
import { registrationQuery } from "@/lib/registrations"
import { matchingSearchSchema, type MatchingSearch } from "@/lib/search"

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
  const [searchQuery, setSearchQuery] = useState("")
  const [distanceInput, setDistanceInput] = useState(
    routeSearch.maxDistanceKm?.toString() ?? ""
  )

  const registrationQueryResult = useQuery(registrationQuery(registrationId))
  const registration = registrationQueryResult.data
  const isVerified = registration?.status === "VERIFIED"

  const offersQueryResult = useQuery(
    offersQuery({ registrationId, limit: 100 })
  )
  const assignmentsQueryResult = useQuery(
    assignmentsQuery({ registrationId, limit: 100 })
  )

  const activeSlot =
    registration?.scheduleSlots.find((slot) => slot.id === selectedSlotId) ??
    registration?.scheduleSlots[0] ??
    null
  const activeSlotId = activeSlot?.id ?? null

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

  function commitDistanceFilter() {
    const trimmed = distanceInput.trim()
    const parsed = trimmed === "" ? undefined : Number(trimmed)
    const next =
      parsed !== undefined && Number.isFinite(parsed) && parsed >= 0
        ? parsed
        : undefined

    setDistanceInput(next?.toString() ?? "")
    void navigate({
      search: (previous): MatchingSearch => ({
        ...previous,
        maxDistanceKm: next,
      }),
      replace: true,
    })
  }

  function resetFilters() {
    setSearchQuery("")
    setDistanceInput("")
    void navigate({
      search: (previous): MatchingSearch => ({
        ...previous,
        maxDistanceKm: undefined,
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
        <div className="mx-auto w-full max-w-6xl">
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
              <div className="flex flex-col gap-10">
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

                  <header className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
                        <span>Onboarding Siswa —</span>
                        <InlineIdentity
                          name={registration.student.name}
                          avatarUrl={registration.student.avatarUrl}
                        />
                      </h1>
                      <RegistrationStatusBadge
                        status={registration.workflowStatus}
                      />
                    </div>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                      <span>{registration.student.grade.levelName}</span>
                      <span className="text-muted-foreground/40">·</span>
                      <span>{registration.student.grade.name}</span>
                      <span className="text-muted-foreground/40">·</span>
                      <span>{registration.sessionsPerWeek} sesi/minggu</span>
                      {registration.student.address ? (
                        <>
                          <span className="text-muted-foreground/40">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPinIcon className="size-3.5 shrink-0" />
                            {registration.student.address}
                          </span>
                        </>
                      ) : null}
                    </p>
                  </header>
                </div>

                {!isVerified ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    <span>
                      Onboarding tutor hanya tersedia untuk pendaftaran
                      berstatus Terverifikasi. Selesaikan verifikasi terlebih
                      dahulu.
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
                    <SlotScheduleList
                      slots={registration.scheduleSlots}
                      offersBySlot={offersBySlot}
                      activeSlotId={activeSlotId}
                      onSelect={setSelectedSlotId}
                    />

                    {activeSlot ? (
                      <CandidateList
                        slot={activeSlot}
                        candidates={candidates}
                        isLoading={candidatesQueryResult.isLoading}
                        isError={candidatesQueryResult.isError}
                        errorMessage={
                          candidatesQueryResult.isError
                            ? getErrorMessage(candidatesQueryResult.error)
                            : null
                        }
                        slotOffers={offersBySlot.get(activeSlot.id) ?? []}
                        searchQuery={searchQuery}
                        onSearchQueryChange={setSearchQuery}
                        distanceInput={distanceInput}
                        onDistanceInputChange={setDistanceInput}
                        onDistanceCommit={commitDistanceFilter}
                        maxDistanceKm={routeSearch.maxDistanceKm}
                        onResetFilters={resetFilters}
                        onSendOffer={(candidate) =>
                          setOfferTarget({ slotId: activeSlot.id, candidate })
                        }
                      />
                    ) : null}

                    <OfferHistory
                      slots={registration.scheduleSlots}
                      offers={offers}
                      isLoading={offersQueryResult.isLoading}
                    />

                    <section className="flex flex-col gap-3">
                      <div>
                        <h2 className="text-base font-semibold tracking-tight">
                          Penugasan & Jadwal Rutin
                        </h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Slot yang sudah diterima tutor dan aktif sebagai
                          jadwal les rutin mingguan.
                        </p>
                      </div>

                      {assignmentsQueryResult.isLoading ? (
                        <Skeleton className="h-20 w-full" />
                      ) : assignmentsQueryResult.isError ? (
                        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                          {getErrorMessage(assignmentsQueryResult.error)}
                        </div>
                      ) : assignments.length === 0 ? (
                        <div className="rounded-md border py-4 text-center text-sm text-muted-foreground">
                          Belum ada jadwal rutin aktif. Terima tawaran tutor
                          untuk memplot slot.
                        </div>
                      ) : (
                        <AssignmentScheduleTable assignments={assignments} />
                      )}
                    </section>
                  </>
                )}
              </div>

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
        </div>
      </PageContent>
    </>
  )
}
