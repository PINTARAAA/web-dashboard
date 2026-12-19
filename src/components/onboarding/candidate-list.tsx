import { IdentityCell } from "@/components/identity-cell"
import { useMemo } from "react"
import {
  CheckIcon,
  MapPinIcon,
  MinusIcon,
  SearchIcon,
  SendIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "cn"
import type { Candidate, OfferSummary } from "@/lib/offers"
import {
  dayOfWeekLabels,
  type RegistrationScheduleSlot,
} from "@/lib/registrations"

const emeraldPill =
  "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
const amberPill =
  "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400"
const redPill =
  "border-red-200/70 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"

function formatDistance(km: number) {
  return `${km.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} km`
}

export function CandidateList({
  slot,
  candidates,
  isLoading,
  isError,
  errorMessage,
  slotOffers,
  searchQuery,
  onSearchQueryChange,
  distanceInput,
  onDistanceInputChange,
  onDistanceCommit,
  maxDistanceKm,
  onResetFilters,
  onSendOffer,
}: {
  slot: RegistrationScheduleSlot
  candidates: Candidate[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  slotOffers: OfferSummary[]
  searchQuery: string
  onSearchQueryChange: (value: string) => void
  distanceInput: string
  onDistanceInputChange: (value: string) => void
  onDistanceCommit: () => void
  maxDistanceKm?: number
  onResetFilters: () => void
  onSendOffer: (candidate: Candidate) => void
}) {
  const query = searchQuery.trim().toLowerCase()
  const hasFilters = query.length > 0 || maxDistanceKm !== undefined

  const filteredCandidates = useMemo(() => {
    if (!query) {
      return candidates
    }

    return candidates.filter(
      (candidate) =>
        candidate.name.toLowerCase().includes(query) ||
        candidate.matchedSubjects.some((subject) =>
          subject.name.toLowerCase().includes(query)
        )
    )
  }, [candidates, query])

  const slotSubjectNames = slot.subjects.map((subject) => subject.name)
  const slotActive = slotOffers.some((offer) => offer.status === "ACCEPTED")

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold tracking-tight">
          Semua Kandidat Tutor
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Menampilkan {filteredCandidates.length} tutor untuk slot{" "}
          {dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}, {slot.startTime} –{" "}
          {slot.endTime}
          {slotSubjectNames.length > 0
            ? ` · ${slotSubjectNames.join(", ")}`
            : null}
        </p>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            placeholder="Cari nama tutor atau mapel..."
            aria-label="Cari nama tutor atau mapel"
          />
        </InputGroup>

        <div className="flex items-center gap-2">
          <InputGroup className="w-40 shrink-0">
            <InputGroupAddon>
              <MapPinIcon />
            </InputGroupAddon>
            <InputGroupInput
              type="number"
              min={0}
              step={0.5}
              value={distanceInput}
              onChange={(event) => onDistanceInputChange(event.target.value)}
              onBlur={onDistanceCommit}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  onDistanceCommit()
                }
              }}
              placeholder="Jarak maks. (km)"
              aria-label="Jarak maksimal dalam kilometer"
              className="tabular-nums"
            />
          </InputGroup>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={onResetFilters}
            >
              Reset
            </Button>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y border-b">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-3 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-5 w-64" />
                </div>
                <Skeleton className="h-8 w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="border-b py-6">
          <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {errorMessage}
          </p>
        </div>
      ) : filteredCandidates.length === 0 ? (
        <div className="flex flex-col justify-between gap-3 border-b py-8 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <span>
            Tidak ada tutor yang sesuai dengan filter pencarian atau jarak
            maksimal.
          </span>
          {hasFilters ? (
            <Button variant="link" size="sm" onClick={onResetFilters}>
              Reset filter
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="divide-y border-b">
          {filteredCandidates.map((candidate) => {
            const ownOffer = slotOffers.find(
              (offer) => offer.tutorId === candidate.tutorId
            )
            const matchesSubject = candidate.matchedSubjects.length > 0
            const distance = candidate.distanceKm
            const isFar = distance !== null && distance > 3

            return (
              <div
                key={candidate.tutorId}
                className="flex flex-col gap-3.5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-2">
                  <IdentityCell
                    name={candidate.name}
                    avatarUrl={candidate.avatarUrl}
                    nameClassName="text-sm font-medium"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {distance !== null ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1 rounded-full px-2 py-0.5 font-medium tabular-nums",
                          isFar
                            ? amberPill
                            : "border-border bg-muted/60 text-muted-foreground"
                        )}
                      >
                        <MapPinIcon />
                        {formatDistance(distance)}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 rounded-full border-border bg-muted/60 px-2 py-0.5 text-muted-foreground"
                      >
                        <MapPinIcon />
                        Jarak belum diisi
                      </Badge>
                    )}

                    {candidate.isAvailableForSlot ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1 rounded-full px-2 py-0.5 font-medium",
                          emeraldPill
                        )}
                      >
                        <CheckIcon />
                        Tersedia
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1 rounded-full px-2 py-0.5 font-medium",
                          redPill
                        )}
                      >
                        <XIcon />
                        Jadwal bentrok
                      </Badge>
                    )}

                    {matchesSubject ? (
                      <Badge
                        variant="outline"
                        className="gap-1 rounded-full border-primary/30 bg-primary/10 px-2 py-0.5 font-medium text-primary dark:border-primary/40 dark:bg-primary/20"
                      >
                        <CheckIcon />
                        Mengampu{" "}
                        {candidate.matchedSubjects
                          .map((subject) => subject.name)
                          .join(", ")}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 rounded-full border-border bg-background px-2 py-0.5 text-muted-foreground"
                      >
                        <MinusIcon />
                        Tidak ada mapel cocok
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="shrink-0 self-start sm:self-center">
                  {ownOffer?.status === "ACCEPTED" ? (
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1.5 rounded-full px-2.5 py-0.5 font-medium",
                        emeraldPill
                      )}
                    >
                      <CheckIcon />
                      Ditugaskan
                    </Badge>
                  ) : ownOffer ? (
                    <Button variant="outline" size="sm" disabled>
                      {ownOffer.status === "PENDING"
                        ? "Menunggu"
                        : "Sudah ditawarkan"}
                    </Button>
                  ) : slotActive ? (
                    <Button variant="outline" size="sm" disabled>
                      Slot sudah terisi
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant={
                        candidate.isAvailableForSlot && matchesSubject
                          ? "default"
                          : "outline"
                      }
                      onClick={() => onSendOffer(candidate)}
                    >
                      <SendIcon data-icon="inline-start" />
                      Kirim tawaran
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
