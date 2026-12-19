import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { UserRole } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import {
  createLessonRequest,
  getLeaveChangeBounds,
  getLessonRequestTypeLabel,
  leaveChangeActionLabels,
  scheduleChangeModeLabels,
  syncLessonRequestCaches,
  type CreateLessonRequestInput,
  type LeaveChangeAction,
  type LessonRequestDetail,
  type LessonRequestType,
  type ScheduleChangeMode,
} from "@/lib/lesson-requests"
import { dayOfWeekLabels } from "@/lib/registrations"
import { schedulesQuery, type ScheduleSlotItem } from "@/lib/schedules"
import { formatDateOnly, todayUtcDateOnly } from "@/lib/utils"

type CreateableType = Exclude<LessonRequestType, "LEAVE_CHANGE">

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

function computeEndTime(
  startTime: string,
  slot: ScheduleSlotItem | undefined
): { value: string; overflow: boolean } {
  if (!slot || !timePattern.test(startTime)) {
    return { value: "", overflow: false }
  }
  const duration =
    timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime)
  const end = timeToMinutes(startTime) + duration
  if (duration <= 0 || end >= 24 * 60) {
    return { value: "", overflow: true }
  }
  const hours = Math.floor(end / 60)
  const minutes = end % 60
  return {
    value: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
    overflow: false,
  }
}

function SlotSummary({ slot }: { slot: ScheduleSlotItem }) {
  return (
    <div className="rounded-md border border-border/80 bg-muted/30 px-3 py-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <IdentityCell
          name={slot.student.name}
          avatarUrl={slot.student.avatarUrl}
          nameClassName="font-medium"
        />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {dayOfWeekLabels[slot.dayOfWeek] ?? "-"} · {slot.startTime}–
          {slot.endTime}
        </span>
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <span>Tutor:</span>
        <InlineIdentity
          name={slot.tutor.name}
          avatarUrl={slot.tutor.avatarUrl}
        />
        {slot.subjects.length > 0
          ? ` · ${slot.subjects.map((subject) => subject.name).join(", ")}`
          : ""}
      </p>
    </div>
  )
}

export function CreateLessonRequestDialog({
  presetSlot,
  initialType = "SCHEDULE_CHANGE",
  role,
  onClose,
  onCreated,
}: {
  presetSlot?: ScheduleSlotItem
  initialType?: CreateableType
  role: UserRole
  onClose: () => void
  onCreated: (detail: LessonRequestDetail) => void
}) {
  const queryClient = useQueryClient()
  const today = todayUtcDateOnly()
  const slotsQuery = useQuery({
    ...schedulesQuery({ page: 1, limit: 100 }),
    enabled: !presetSlot,
  })
  const slots = slotsQuery.data?.data ?? []

  const [type, setType] = useState<CreateableType>(initialType)
  const [slotId, setSlotId] = useState(presetSlot?.id ?? "")
  const [changeMode, setChangeMode] = useState<ScheduleChangeMode>("TEMPORARY")
  const [newDayOfWeek, setNewDayOfWeek] = useState(
    String(presetSlot?.dayOfWeek ?? 1)
  )
  const [newStartTime, setNewStartTime] = useState(
    presetSlot?.startTime ?? "15:00"
  )
  const [scheduleFrom, setScheduleFrom] = useState(today)
  const [scheduleTo, setScheduleTo] = useState("")
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(today)
  const [effectiveDate, setEffectiveDate] = useState(today)
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const selectedSlot =
    presetSlot ?? slots.find((slot) => slot.id === slotId) ?? undefined
  const dayItems = Object.fromEntries(
    Object.entries(dayOfWeekLabels).map(([value, label]) => [value, label])
  )
  const typeItems: Record<string, string> = {
    SCHEDULE_CHANGE: "Perubahan Jadwal",
    LEAVE: "Cuti Les",
    TERMINATION: getLessonRequestTypeLabel("TERMINATION", role),
  }
  const endTime = computeEndTime(newStartTime, selectedSlot)

  const mutation = useMutation({
    mutationFn: (input: CreateLessonRequestInput) => createLessonRequest(input),
    onSuccess: (detail) => {
      toast.success("Permohonan berhasil diajukan.")
      syncLessonRequestCaches(queryClient, detail)
      onCreated(detail)
    },
    onError: (mutationError) => {
      setServerError(getErrorMessage(mutationError))
    },
  })

  function handleSlotChange(value: string | null) {
    if (!value) {
      return
    }
    setSlotId(value)
    setError(null)
    setServerError(null)
    const slot = slots.find((item) => item.id === value)
    if (slot) {
      setNewDayOfWeek(String(slot.dayOfWeek))
      setNewStartTime(slot.startTime)
    }
  }

  function buildPayload(): CreateLessonRequestInput | null {
    const trimmedReason = reason.trim()
    if (trimmedReason.length > 1000) {
      setError("Alasan maksimal 1000 karakter.")
      return null
    }
    if (!selectedSlot) {
      setError("Pilih slot jadwal terlebih dahulu.")
      return null
    }

    if (type === "SCHEDULE_CHANGE") {
      if (!timePattern.test(newStartTime)) {
        setError("Jam mulai wajib diisi dengan format yang valid.")
        return null
      }
      if (!scheduleFrom) {
        setError("Tanggal mulai berlaku wajib diisi.")
        return null
      }
      if (scheduleFrom < today) {
        setError("Tanggal mulai berlaku tidak boleh mundur dari hari ini.")
        return null
      }
      if (changeMode === "TEMPORARY" && !scheduleTo) {
        setError(
          "Tanggal selesai berlaku wajib diisi untuk perubahan sementara."
        )
        return null
      }
      if (changeMode === "TEMPORARY" && scheduleTo < scheduleFrom) {
        setError("Tanggal selesai tidak boleh sebelum tanggal mulai.")
        return null
      }
      if (endTime.overflow) {
        setError("Jam selesai melewati batas 24:00.")
        return null
      }
      return {
        type,
        scheduleSlotId: selectedSlot.id,
        changeMode,
        newDayOfWeek: Number(newDayOfWeek),
        newStartTime,
        effectiveFrom: scheduleFrom,
        effectiveTo: changeMode === "TEMPORARY" ? scheduleTo : undefined,
        reason: trimmedReason || undefined,
      }
    }

    if (type === "LEAVE") {
      if (!startDate || !endDate) {
        setError("Tanggal mulai dan tanggal akhir wajib diisi.")
        return null
      }
      if (startDate < today) {
        setError("Tanggal mulai tidak boleh mundur dari hari ini.")
        return null
      }
      if (endDate < startDate) {
        setError("Tanggal akhir tidak boleh sebelum tanggal mulai.")
        return null
      }
      return {
        type,
        scheduleSlotId: selectedSlot.id,
        startDate,
        endDate,
        reason: trimmedReason || undefined,
      }
    }

    if (!effectiveDate) {
      setError("Tanggal efektif berhenti wajib diisi.")
      return null
    }
    if (effectiveDate < today) {
      setError("Tanggal efektif tidak boleh mundur dari hari ini.")
      return null
    }
    return {
      type,
      scheduleSlotId: selectedSlot.id,
      effectiveDate,
      reason: trimmedReason || undefined,
    }
  }

  const slotsError = slotsQuery.isError ? getErrorMessage(slotsQuery.error) : null
  const noSlots =
    !presetSlot &&
    !slotsQuery.isLoading &&
    !slotsQuery.isError &&
    slots.length === 0

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ajukan permohonan</DialogTitle>
          <DialogDescription>
            Permohonan berlaku untuk satu slot jadwal rutin. Pihak lawan akan
            menerima permohonan ini untuk diputuskan.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)
            const payload = buildPayload()
            if (payload) {
              mutation.mutate(payload)
            }
          }}
        >
          <Field>
            <FieldLabel htmlFor="request-type">Jenis permohonan</FieldLabel>
            <Select
              items={typeItems}
              value={type}
              onValueChange={(value) => {
                if (value) {
                  setType(value as CreateableType)
                  setError(null)
                  setServerError(null)
                }
              }}
            >
              <SelectTrigger id="request-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {(
                    [
                      "SCHEDULE_CHANGE",
                      "LEAVE",
                      "TERMINATION",
                    ] as CreateableType[]
                  ).map((value) => (
                    <SelectItem key={value} value={value}>
                      {typeItems[value]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          {presetSlot ? (
            <Field>
              <FieldLabel>Slot jadwal</FieldLabel>
              <SlotSummary slot={presetSlot} />
            </Field>
          ) : (
            <Field>
              <FieldLabel htmlFor="request-slot">Slot jadwal</FieldLabel>
              {slotsError ? (
                <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                  {slotsError}
                </p>
              ) : noSlots ? (
                <p className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                  Belum ada slot jadwal aktif yang dapat diajukan permohonan.
                </p>
              ) : (
                <Select
                  items={Object.fromEntries(
                    slots.map((slot) => [
                      slot.id,
                      `${slot.student.name} · ${dayOfWeekLabels[slot.dayOfWeek] ?? "-"} ${slot.startTime}–${slot.endTime}`,
                    ])
                  )}
                  value={slotId}
                  disabled={slotsQuery.isLoading}
                  onValueChange={handleSlotChange}
                >
                  <SelectTrigger id="request-slot" className="w-full">
                    <SelectValue placeholder="Pilih slot jadwal" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {slots.map((slot) => (
                        <SelectItem key={slot.id} value={slot.id}>
                          {slot.student.name} ·{" "}
                          {dayOfWeekLabels[slot.dayOfWeek] ?? "-"}{" "}
                          {slot.startTime}–{slot.endTime}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
              {selectedSlot ? (
                <div className="mt-2">
                  <SlotSummary slot={selectedSlot} />
                </div>
              ) : null}
            </Field>
          )}

          {type === "SCHEDULE_CHANGE" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="request-change-mode">
                    Mode perubahan
                  </FieldLabel>
                  <Select
                    items={scheduleChangeModeLabels}
                    value={changeMode}
                    onValueChange={(value) => {
                      if (value) {
                        setChangeMode(value as ScheduleChangeMode)
                      }
                    }}
                  >
                    <SelectTrigger id="request-change-mode" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {Object.entries(scheduleChangeModeLabels).map(
                          ([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          )
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="request-day">Hari baru</FieldLabel>
                  <Select
                    items={dayItems}
                    value={newDayOfWeek}
                    onValueChange={(value) => {
                      if (value) {
                        setNewDayOfWeek(String(value))
                      }
                    }}
                  >
                    <SelectTrigger id="request-day" className="w-full">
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
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={endTime.overflow}>
                  <FieldLabel htmlFor="request-start-time">Jam mulai</FieldLabel>
                  <Input
                    id="request-start-time"
                    type="time"
                    value={newStartTime}
                    onChange={(event) => {
                      setNewStartTime(event.target.value)
                      setError(null)
                    }}
                  />
                </Field>
                <Field data-invalid={endTime.overflow}>
                  <FieldLabel htmlFor="request-end-time">
                    Jam selesai (otomatis)
                  </FieldLabel>
                  <Input
                    id="request-end-time"
                    type="time"
                    value={endTime.value}
                    readOnly
                    tabIndex={-1}
                    className="bg-muted/50 text-muted-foreground focus-visible:ring-0"
                  />
                  {endTime.overflow ? (
                    <FieldError>Jam selesai melewati batas 24:00.</FieldError>
                  ) : (
                    <FieldDescription>
                      Dihitung dari durasi slot jadwal asal.
                    </FieldDescription>
                  )}
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="request-effective-from">
                    Berlaku mulai
                  </FieldLabel>
                  <Input
                    id="request-effective-from"
                    type="date"
                    min={today}
                    value={scheduleFrom}
                    onChange={(event) => setScheduleFrom(event.target.value)}
                  />
                </Field>
                {changeMode === "TEMPORARY" ? (
                  <Field>
                    <FieldLabel htmlFor="request-effective-to">
                      Berlaku sampai
                    </FieldLabel>
                    <Input
                      id="request-effective-to"
                      type="date"
                      min={scheduleFrom || today}
                      value={scheduleTo}
                      onChange={(event) => setScheduleTo(event.target.value)}
                    />
                  </Field>
                ) : (
                  <p className="self-end pb-2 text-sm text-muted-foreground">
                    Perubahan permanen berlaku seterusnya sejak tanggal mulai.
                  </p>
                )}
              </div>
            </>
          ) : null}

          {type === "LEAVE" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="request-leave-start">
                  Tanggal mulai cuti
                </FieldLabel>
                <Input
                  id="request-leave-start"
                  type="date"
                  min={today}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="request-leave-end">
                  Tanggal akhir cuti
                </FieldLabel>
                <Input
                  id="request-leave-end"
                  type="date"
                  min={startDate || today}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </Field>
              <FieldDescription className="sm:col-span-2">
                Selama cuti tidak ada sesi, tagihan, maupun honor. Jadwal normal
                kembali otomatis setelah tanggal akhir.
              </FieldDescription>
            </div>
          ) : null}

          {type === "TERMINATION" ? (
            <>
              <Field>
                <FieldLabel htmlFor="request-termination-date">
                  Tanggal efektif berhenti
                </FieldLabel>
                <Input
                  id="request-termination-date"
                  type="date"
                  min={today}
                  value={effectiveDate}
                  onChange={(event) => setEffectiveDate(event.target.value)}
                />
              </Field>
              <p className="rounded-md border border-amber-200/70 bg-amber-50 px-3 py-2 text-sm text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                Permohonan {getLessonRequestTypeLabel("TERMINATION", role)}{" "}
                diputuskan oleh Admin. Pihak lawan hanya diberi tahu dan tidak
                perlu memberikan persetujuan.
              </p>
            </>
          ) : null}

          <Field>
            <FieldLabel htmlFor="request-reason">Alasan (opsional)</FieldLabel>
            <Textarea
              id="request-reason"
              value={reason}
              maxLength={1000}
              placeholder="Tambahkan alasan permohonan bila diperlukan"
              onChange={(event) => {
                setReason(event.target.value)
                setError(null)
                setServerError(null)
              }}
            />
          </Field>

          {error ? <FieldError>{error}</FieldError> : null}
          {serverError ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {serverError}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose
              render={<Button variant="outline" disabled={mutation.isPending} />}
            >
              Batal
            </DialogClose>
            <Button
              type="submit"
              disabled={mutation.isPending || !selectedSlot}
            >
              {mutation.isPending ? "Mengajukan..." : "Ajukan permohonan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function LeaveChangeDialog({
  scheduleSlotId,
  studentName,
  targetRequest,
  onClose,
  onCreated,
}: {
  scheduleSlotId: string
  studentName?: string
  targetRequest: {
    id: string
    effectiveFrom: string | null
    effectiveTo: string | null
  }
  onClose: () => void
  onCreated: (detail: LessonRequestDetail) => void
}) {
  const queryClient = useQueryClient()
  const bounds = getLeaveChangeBounds(targetRequest)
  const [action, setAction] = useState<LeaveChangeAction>(
    bounds.canShorten ? "SHORTEN" : "CANCEL"
  )
  const [newEndDate, setNewEndDate] = useState(
    bounds.canShorten ? bounds.maxEndDate : ""
  )
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      createLessonRequest({
        type: "LEAVE_CHANGE",
        scheduleSlotId,
        targetRequestId: targetRequest.id,
        action,
        newEndDate: action === "SHORTEN" ? newEndDate : undefined,
        reason: reason.trim() || undefined,
      }),
    onSuccess: (detail) => {
      toast.success("Permohonan perubahan cuti berhasil diajukan.")
      syncLessonRequestCaches(queryClient, detail)
      onCreated(detail)
    },
    onError: (mutationError) => {
      setServerError(getErrorMessage(mutationError))
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Perubahan cuti</DialogTitle>
          <DialogDescription>
            {studentName ? `Cuti les ${studentName}` : "Cuti les"}{" "}
            {targetRequest.effectiveFrom && targetRequest.effectiveTo
              ? `pada ${formatDateOnly(targetRequest.effectiveFrom)} – ${formatDateOnly(targetRequest.effectiveTo)}`
              : ""}
            . Ajukan perpendekan atau pembatalan cuti yang sudah disetujui.
          </DialogDescription>
        </DialogHeader>
        {!bounds.canChange ? (
          <>
            <p className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
              Cuti ini sudah berakhir sehingga tidak dapat diubah lagi.
            </p>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Tutup
              </DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              setError(null)
              setServerError(null)
              if (action === "SHORTEN") {
                if (!newEndDate) {
                  setError("Tanggal akhir baru wajib diisi.")
                  return
                }
                if (newEndDate < bounds.minEndDate) {
                  setError(
                    `Tanggal akhir baru minimal ${formatDateOnly(bounds.minEndDate)}.`
                  )
                  return
                }
                if (newEndDate > bounds.maxEndDate) {
                  setError(
                    `Tanggal akhir baru harus sebelum ${formatDateOnly(targetRequest.effectiveTo ?? "")}.`
                  )
                  return
                }
              }
              if (reason.trim().length > 1000) {
                setError("Alasan maksimal 1000 karakter.")
                return
              }
              mutation.mutate()
            }}
          >
            <Field>
              <FieldLabel htmlFor="leave-change-action">Tindakan</FieldLabel>
              <Select
                items={leaveChangeActionLabels}
                value={action}
                onValueChange={(value) => {
                  if (value) {
                    setAction(value as LeaveChangeAction)
                  }
                }}
              >
                <SelectTrigger id="leave-change-action" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {Object.entries(leaveChangeActionLabels).map(
                      ([value, label]) => (
                        <SelectItem
                          key={value}
                          value={value}
                          disabled={
                            value === "SHORTEN" && !bounds.canShorten
                          }
                        >
                          {label}
                        </SelectItem>
                      )
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            {action === "SHORTEN" ? (
              <Field>
                <FieldLabel htmlFor="leave-change-end">
                  Tanggal akhir baru
                </FieldLabel>
                <Input
                  id="leave-change-end"
                  type="date"
                  min={bounds.minEndDate}
                  max={bounds.maxEndDate}
                  value={newEndDate}
                  onChange={(event) => setNewEndDate(event.target.value)}
                />
                <FieldDescription>
                  Harus sebelum tanggal akhir cuti saat ini
                  {targetRequest.effectiveTo
                    ? ` (${formatDateOnly(targetRequest.effectiveTo)})`
                    : ""}
                  .
                </FieldDescription>
              </Field>
            ) : (
              <p className="text-sm text-muted-foreground">
                Cuti akan dibatalkan seluruhnya bila belum mulai, atau berakhir
                kemarin bila cuti sedang berjalan.
              </p>
            )}
            <Field>
              <FieldLabel htmlFor="leave-change-reason">
                Alasan (opsional)
              </FieldLabel>
              <Textarea
                id="leave-change-reason"
                value={reason}
                maxLength={1000}
                onChange={(event) => setReason(event.target.value)}
              />
            </Field>
            {error ? <FieldError>{error}</FieldError> : null}
            {serverError ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {serverError}
              </p>
            ) : null}
            <DialogFooter>
              <DialogClose
                render={<Button variant="outline" disabled={mutation.isPending} />}
              >
                Batal
              </DialogClose>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Mengajukan..." : "Ajukan perubahan"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
