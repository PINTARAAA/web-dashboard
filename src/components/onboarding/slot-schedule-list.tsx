import { Badge } from "@/components/ui/badge"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "cn"
import type { OfferSummary } from "@/lib/offers"
import {
  dayOfWeekLabels,
  type RegistrationScheduleSlot,
} from "@/lib/registrations"

function getSlotStatus(
  slot: RegistrationScheduleSlot,
  slotOffers: OfferSummary[]
) {
  const accepted = slotOffers.find((offer) => offer.status === "ACCEPTED")
  const pendingCount = slotOffers.filter(
    (offer) => offer.status === "PENDING"
  ).length
  const rejected = slotOffers.some((offer) => offer.status === "REJECTED")
  const tutorName = accepted?.tutorName ?? slot.tutor?.name ?? null

  if (tutorName) {
    return {
      label: `Terplot: ${tutorName}`,
      pill: "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400",
      dot: "bg-emerald-500",
    }
  }

  if (pendingCount > 0) {
    return {
      label: `Menunggu respons (${pendingCount})`,
      pill: "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400",
      dot: "bg-amber-500",
    }
  }

  if (rejected) {
    return {
      label: "Ditolak",
      pill: "border-red-200/70 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400",
      dot: "bg-red-500",
    }
  }

  return {
    label: "Belum diplot",
    pill: "border-border bg-muted text-muted-foreground",
    dot: null,
  }
}

export function SlotScheduleList({
  slots,
  offersBySlot,
  activeSlotId,
  onSelect,
}: {
  slots: RegistrationScheduleSlot[]
  offersBySlot: Map<string, OfferSummary[]>
  activeSlotId: string | null
  onSelect: (slotId: string) => void
}) {
  const scheduledCount = slots.filter((slot) => {
    const slotOffers = offersBySlot.get(slot.id) ?? []
    return (
      Boolean(slot.tutor) ||
      slotOffers.some((offer) => offer.status === "ACCEPTED")
    )
  }).length

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            Slot Jadwal Siswa ({slots.length})
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Pilih slot untuk memperbarui indikator kecocokan seluruh kandidat
            tutor di bawah.
          </p>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {scheduledCount}/{slots.length} terplot
        </span>
      </div>

      <RadioGroup
        value={activeSlotId ?? ""}
        onValueChange={(value) => {
          if (typeof value === "string") {
            onSelect(value)
          }
        }}
        className="grid gap-3 md:grid-cols-2"
      >
        {slots.map((slot) => {
          const radioId = `slot-${slot.id}`
          const slotOffers = offersBySlot.get(slot.id) ?? []
          const status = getSlotStatus(slot, slotOffers)

          return (
            <FieldLabel key={slot.id} htmlFor={radioId}>
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle className="flex-wrap gap-x-2.5">
                    <span className="font-semibold">
                      {dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}
                    </span>
                    <span className="font-mono text-[13px] font-normal text-muted-foreground tabular-nums">
                      {slot.startTime} – {slot.endTime}
                    </span>
                  </FieldTitle>
                  <FieldDescription className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {slot.subjects.map((subject) => (
                      <Badge
                        key={subject.id}
                        variant="secondary"
                        className="rounded-full border border-border/70 px-2.5 text-xs font-medium"
                      >
                        {subject.name}
                      </Badge>
                    ))}
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1.5 rounded-full px-2.5 py-0.5 font-medium",
                        status.pill
                      )}
                    >
                      {status.dot ? (
                        <span
                          className={cn("size-1.5 rounded-full", status.dot)}
                        />
                      ) : null}
                      {status.label}
                    </Badge>
                  </FieldDescription>
                </FieldContent>
                <RadioGroupItem value={slot.id} id={radioId} />
              </Field>
            </FieldLabel>
          )
        })}
      </RadioGroup>
    </section>
  )
}
