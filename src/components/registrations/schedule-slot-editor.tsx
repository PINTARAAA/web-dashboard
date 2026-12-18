import { PlusIcon, Trash2Icon, XIcon } from "lucide-react"

import { SubjectPickerPopover } from "@/components/registrations/subject-picker-popover"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { dayOfWeekLabels } from "@/lib/registrations"
import type { ScheduleSlotFormValues } from "@/lib/schemas/registrations"

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

type ScheduleSubject = {
  id: string
  name: string
}

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

function formatMinutes(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

function getEndTime(startTime: string, durationMinutes: number | null) {
  if (!timePattern.test(startTime) || !durationMinutes) {
    return null
  }
  return timeToMinutes(startTime) + durationMinutes
}

function formatEndTime(
  startTime: string,
  durationMinutes: number | null
): string | null {
  const end = getEndTime(startTime, durationMinutes)
  if (end === null) {
    return null
  }
  if (end >= 24 * 60) {
    return "Melewati 24:00"
  }
  return formatMinutes(end)
}

export function ScheduleSlotEditor({
  slots,
  subjects,
  durationMinutes,
  errors,
  disabled,
  canAdd,
  onAddSlot,
  onUpdateSlot,
  onRemoveSlot,
}: {
  slots: ScheduleSlotFormValues[]
  subjects: ScheduleSubject[]
  durationMinutes: number | null
  errors: Record<string, string>
  disabled: boolean
  canAdd: boolean
  onAddSlot: (slot: ScheduleSlotFormValues) => void
  onUpdateSlot: (
    index: number,
    updates: Partial<ScheduleSlotFormValues>
  ) => void
  onRemoveSlot: (index: number) => void
}) {
  const dayItems = Object.fromEntries(
    Object.entries(dayOfWeekLabels).map(([value, label]) => [value, label])
  )

  function subjectName(subjectId: string) {
    return (
      subjects.find((subject) => subject.id === subjectId)?.name ?? subjectId
    )
  }

  function addSlot() {
    const usedDays = new Set(slots.map((slot) => slot.dayOfWeek))
    const nextDay =
      Object.keys(dayOfWeekLabels).find((day) => !usedDays.has(day)) ?? "5"
    onAddSlot({
      dayOfWeek: nextDay,
      startTime: "15:00",
      subjectIds: [],
    })
  }

  function removeSlotSubject(slotIndex: number, subjectId: string) {
    const slot = slots[slotIndex]
    if (!slot) {
      return
    }
    onUpdateSlot(slotIndex, {
      subjectIds: slot.subjectIds.filter((id) => id !== subjectId),
    })
  }

  return (
    <>
      <div className="mt-2 overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Hari</TableHead>
              <TableHead>Jam</TableHead>
              <TableHead>Mata Pelajaran</TableHead>
              <TableHead className="w-14 pr-4 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slots.map((slot, index) => {
              const dayError = errors[`scheduleSlots.${index}.dayOfWeek`]
              const startError = errors[`scheduleSlots.${index}.startTime`]
              const subjectError = errors[`scheduleSlots.${index}.subjectIds`]
              const endLabel = formatEndTime(slot.startTime, durationMinutes)
              const endOverflow = endLabel === "Melewati 24:00"
              return (
                <TableRow
                  key={index}
                  className="align-top hover:bg-transparent"
                >
                  <TableCell className="min-w-32 py-3 pl-4">
                    <Field className="gap-1.5" data-invalid={Boolean(dayError)}>
                      <Select
                        items={dayItems}
                        value={slot.dayOfWeek}
                        disabled={disabled}
                        onValueChange={(value) => {
                          if (value) {
                            onUpdateSlot(index, { dayOfWeek: String(value) })
                          }
                        }}
                      >
                        <SelectTrigger
                          id={`schedule-slot-day-${index}`}
                          className="w-full"
                          aria-label={`Hari slot jadwal ${index + 1}`}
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
                  </TableCell>
                  <TableCell className="min-w-56 py-3">
                    <Field
                      className="gap-1.5"
                      data-invalid={Boolean(startError)}
                    >
                      <div className="flex items-center gap-1.5">
                        <Input
                          id={`schedule-slot-start-${index}`}
                          type="time"
                          className="w-28"
                          value={slot.startTime}
                          disabled={disabled}
                          aria-label={`Jam mulai slot jadwal ${index + 1}`}
                          aria-invalid={Boolean(startError)}
                          onChange={(event) =>
                            onUpdateSlot(index, {
                              startTime: event.target.value,
                            })
                          }
                        />
                        <span className="text-muted-foreground">-</span>
                        <Input
                          type="time"
                          className="w-28 bg-muted/50 text-muted-foreground focus-visible:ring-0"
                          value={endOverflow ? "" : (endLabel ?? "")}
                          readOnly
                          tabIndex={-1}
                          aria-label={`Jam selesai otomatis slot jadwal ${index + 1}`}
                          aria-invalid={endOverflow}
                        />
                      </div>
                      {startError ? (
                        <FieldError>{startError}</FieldError>
                      ) : null}
                      {endOverflow ? (
                        <FieldError>
                          Jam selesai melewati batas 24:00.
                        </FieldError>
                      ) : null}
                    </Field>
                  </TableCell>
                  <TableCell className="min-w-60 py-3 whitespace-normal">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {slot.subjectIds.length === 0 ? (
                        <span className="text-sm text-muted-foreground">
                          Belum ada mapel
                        </span>
                      ) : (
                        slot.subjectIds.map((subjectId) => (
                          <Badge
                            key={subjectId}
                            variant="secondary"
                            className="h-7 gap-1.5 rounded-full border border-border/70 px-2.5 pr-1.5 text-xs font-medium"
                          >
                            {subjectName(subjectId)}
                            <button
                              type="button"
                              disabled={disabled}
                              className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                              aria-label={`Hapus ${subjectName(subjectId)} dari slot ${index + 1}`}
                              onClick={() =>
                                removeSlotSubject(index, subjectId)
                              }
                            >
                              <XIcon className="size-3.5" />
                            </button>
                          </Badge>
                        ))
                      )}
                      <SubjectPickerPopover
                        subjects={subjects}
                        selectedIds={slot.subjectIds}
                        disabled={disabled || !canAdd}
                        slotIndex={index}
                        onChange={(subjectIds) =>
                          onUpdateSlot(index, { subjectIds })
                        }
                      />
                    </div>
                    {subjectError ? (
                      <FieldError>{subjectError}</FieldError>
                    ) : null}
                  </TableCell>
                  <TableCell className="py-3 pr-4 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled || slots.length <= 1}
                      aria-label={`Hapus slot jadwal ${index + 1}`}
                      onClick={() => onRemoveSlot(index)}
                    >
                      <Trash2Icon />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || !canAdd || slots.length >= 7}
          onClick={addSlot}
        >
          <PlusIcon data-icon="inline-start" />
          Tambah Slot Jadwal
        </Button>
      </div>
    </>
  )
}
