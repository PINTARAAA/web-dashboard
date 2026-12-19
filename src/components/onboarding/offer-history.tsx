import { IdentityCell } from "@/components/identity-cell"
import { Link } from "@tanstack/react-router"

import { OfferStatusBadge } from "@/components/offers/offer-status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { OfferSummary } from "@/lib/offers"
import {
  dayOfWeekLabels,
  type RegistrationScheduleSlot,
} from "@/lib/registrations"
import { formatDateTime } from "@/lib/utils"

export function OfferHistory({
  slots,
  offers,
  isLoading,
}: {
  slots: RegistrationScheduleSlot[]
  offers: OfferSummary[]
  isLoading: boolean
}) {
  const slotById = new Map(slots.map((slot) => [slot.id, slot]))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            Riwayat Tawaran
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Daftar seluruh tawaran yang pernah dikirim untuk semua slot.
          </p>
        </div>
        {!isLoading && offers.length > 0 ? (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {offers.length} tawaran
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2 rounded-md border p-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-md border py-4 text-center text-sm text-muted-foreground">
          Belum ada tawaran yang dikirim untuk slot mana pun.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Slot</TableHead>
                <TableHead>Tutor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ditawarkan</TableHead>
                <TableHead className="w-28 pr-4 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map((offer) => {
                const slot = slotById.get(offer.registrationSlotId)
                const subjectNames =
                  slot?.subjects.map((subject) => subject.name) ?? []

                return (
                  <TableRow key={offer.id} className="hover:bg-transparent">
                    <TableCell className="py-3 pl-4 align-top">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-semibold">
                          {slot
                            ? (dayOfWeekLabels[slot.dayOfWeek] ?? "Hari")
                            : "Slot tidak ditemukan"}
                        </span>
                        {slot ? (
                          <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
                            {slot.startTime} – {slot.endTime}
                          </span>
                        ) : null}
                      </div>
                      {subjectNames.length > 0 ? (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {slot?.subjects.map((subject) => (
                            <Badge
                              key={subject.id}
                              variant="secondary"
                              className="rounded-full border border-border/70 px-2.5 text-xs font-medium"
                            >
                              {subject.name}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="py-3 align-top">
                      <IdentityCell
                        name={offer.tutorName}
                        avatarUrl={offer.tutorAvatarUrl}
                        nameClassName="text-sm font-medium"
                      />
                      <Link
                        to="/dashboard/offers/$offerId"
                        params={{ offerId: offer.id }}
                        className="sr-only"
                      >
                        Detail tawaran {offer.tutorName}
                      </Link>
                    </TableCell>
                    <TableCell className="py-3 align-top">
                      <div className="flex flex-col items-start gap-1">
                        <OfferStatusBadge status={offer.status} />
                        {offer.supersededAt ? (
                          <span className="text-xs text-muted-foreground">
                            Digantikan
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="py-3 align-top text-sm text-muted-foreground">
                      {formatDateTime(offer.createdAt)}
                    </TableCell>
                    <TableCell className="py-3 pr-4 text-right align-top">
                      <Button
                        variant="ghost"
                        size="sm"
                        render={
                          <Link
                            to="/dashboard/offers/$offerId"
                            params={{ offerId: offer.id }}
                          />
                        }
                      >
                        Lihat tawaran
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
