import { PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { dayOfWeekLabels } from "@/lib/registrations"

export type TutorAvailabilityFormSlot = {
  dayOfWeek: string
  startTime: string
  endTime: string
}

const dayItems = Object.fromEntries(
  Object.entries(dayOfWeekLabels).map(([value, label]) => [value, label])
)

export function TutorAvailabilityEditor({
  slots,
  onChange,
  errors = {},
  disabled = false,
}: {
  slots: TutorAvailabilityFormSlot[]
  onChange: (next: TutorAvailabilityFormSlot[]) => void
  errors?: Record<string, string>
  disabled?: boolean
}) {
  function updateSlot(
    index: number,
    updates: Partial<TutorAvailabilityFormSlot>
  ) {
    onChange(
      slots.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, ...updates } : slot
      )
    )
  }

  function addSlot() {
    const nextDay = (slots.length % 7) + 1
    onChange([
      ...slots,
      {
        dayOfWeek: String(nextDay),
        startTime: "15:00",
        endTime: "18:00",
      },
    ])
  }

  function removeSlot(index: number) {
    onChange(slots.filter((_, slotIndex) => slotIndex !== index))
  }

  return (
    <div className="flex flex-col gap-4">
      {slots.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada slot ketersediaan. Tambahkan slot agar tutor dapat
          dicocokkan dengan preferensi jadwal siswa.
        </p>
      ) : (
        <div>
          <div className="hidden gap-3 pb-2 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[1.2fr_1fr_1fr_36px]">
            <span>Hari</span>
            <span>Mulai</span>
            <span>Selesai</span>
            <span />
          </div>
          <div>
            {slots.map((slot, index) => {
              const dayError = errors[`availability.${index}.dayOfWeek`]
              const startError = errors[`availability.${index}.startTime`]
              const endError = errors[`availability.${index}.endTime`]

              return (
                <div
                  key={index}
                  className="grid gap-3 border-t py-3 first:border-t-0 sm:grid-cols-[1.2fr_1fr_1fr_36px] sm:items-start"
                >
                  <Field
                    className="gap-1.5"
                    data-invalid={Boolean(dayError)}
                  >
                    <FieldLabel
                      htmlFor={`tutor-slot-day-${index}`}
                      className="text-xs text-muted-foreground sm:sr-only"
                    >
                      Hari
                    </FieldLabel>
                    <Select
                      items={dayItems}
                      value={slot.dayOfWeek}
                      disabled={disabled}
                      onValueChange={(value) => {
                        if (value) {
                          updateSlot(index, { dayOfWeek: String(value) })
                        }
                      }}
                    >
                      <SelectTrigger
                        id={`tutor-slot-day-${index}`}
                        className="w-full"
                        aria-invalid={Boolean(dayError)}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {Object.entries(dayOfWeekLabels).map(
                            ([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            )
                          )}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {dayError ? <FieldError>{dayError}</FieldError> : null}
                  </Field>

                  <Field
                    className="gap-1.5"
                    data-invalid={Boolean(startError)}
                  >
                    <FieldLabel
                      htmlFor={`tutor-slot-start-${index}`}
                      className="text-xs text-muted-foreground sm:sr-only"
                    >
                      Mulai
                    </FieldLabel>
                    <Input
                      id={`tutor-slot-start-${index}`}
                      type="time"
                      value={slot.startTime}
                      disabled={disabled}
                      aria-invalid={Boolean(startError)}
                      onChange={(event) =>
                        updateSlot(index, { startTime: event.target.value })
                      }
                    />
                    {startError ? <FieldError>{startError}</FieldError> : null}
                  </Field>

                  <Field className="gap-1.5" data-invalid={Boolean(endError)}>
                    <FieldLabel
                      htmlFor={`tutor-slot-end-${index}`}
                      className="text-xs text-muted-foreground sm:sr-only"
                    >
                      Selesai
                    </FieldLabel>
                    <Input
                      id={`tutor-slot-end-${index}`}
                      type="time"
                      value={slot.endTime}
                      disabled={disabled}
                      aria-invalid={Boolean(endError)}
                      onChange={(event) =>
                        updateSlot(index, { endTime: event.target.value })
                      }
                    />
                    {endError ? <FieldError>{endError}</FieldError> : null}
                  </Field>

                  <div className="flex justify-end sm:pt-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="mt-5 sm:mt-0"
                      disabled={disabled}
                      aria-label={`Hapus slot ketersediaan ${index + 1}`}
                      onClick={() => removeSlot(index)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={addSlot}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah slot
        </Button>
        {errors.availability ? (
          <FieldError>{errors.availability}</FieldError>
        ) : null}
      </div>
    </div>
  )
}
