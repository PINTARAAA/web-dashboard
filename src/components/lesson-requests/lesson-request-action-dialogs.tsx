import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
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
import { Textarea } from "@/components/ui/textarea"
import type { UserRole } from "@/lib/api"
import { ApiError, getErrorMessage } from "@/lib/http"
import {
  acceptLessonRequest,
  approveLessonRequest,
  cancelLessonRequest,
  counterOfferLessonRequest,
  formatRequestSummary,
  getLessonRequestTypeLabel,
  leaveChangeActionLabels,
  lessonRequestQuery,
  rejectLessonRequest,
  revokeLessonRequest,
  scheduleChangeModeLabels,
  syncLessonRequestCaches,
  type CounterOfferInput,
  type LeaveChangeAction,
  type LessonRequestDetail,
  type ScheduleChangeMode,
} from "@/lib/lesson-requests"
import { dayOfWeekLabels } from "@/lib/registrations"
import { todayUtcDateOnly } from "@/lib/utils"

export type LessonRequestNoteAction =
  | "accept"
  | "reject"
  | "cancel"
  | "approve"
  | "revoke"

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

function computeEndTimeLabel(
  startTime: string,
  baseStart: string,
  baseEnd: string
) {
  if (!timePattern.test(startTime)) {
    return { value: "", overflow: false }
  }
  const duration = timeToMinutes(baseEnd) - timeToMinutes(baseStart)
  const end = timeToMinutes(startTime) + duration
  if (duration <= 0) {
    return { value: "", overflow: true }
  }
  if (end >= 24 * 60) {
    return { value: "", overflow: true }
  }
  const hours = Math.floor(end / 60)
  const minutes = end % 60
  return {
    value: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
    overflow: false,
  }
}

export function LessonRequestNoteDialog({
  request,
  action,
  viewerRole,
  onClose,
}: {
  request: Pick<LessonRequestDetail, "id" | "type" | "student">
  action: LessonRequestNoteAction
  viewerRole: UserRole
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const typeLabel = getLessonRequestTypeLabel(request.type, viewerRole)
  const requiresNote = action === "reject" || action === "revoke"

  const config = {
    accept: {
      title: "Setujui permohonan?",
      description: `Permohonan ${typeLabel} untuk ${request.student.name} akan disetujui dan diterapkan sesuai ketentuan.`,
      noteLabel: "Catatan (opsional)",
      submitLabel: "Setujui permohonan",
      successMessage: "Permohonan berhasil disetujui.",
      destructive: false,
    },
    reject: {
      title: "Tolak permohonan?",
      description: `Permohonan ${typeLabel} untuk ${request.student.name} akan ditolak. Jelaskan alasan penolakan.`,
      noteLabel: "Alasan penolakan",
      submitLabel: "Tolak permohonan",
      successMessage: "Permohonan berhasil ditolak.",
      destructive: true,
    },
    cancel: {
      title: "Batalkan permohonan?",
      description: `Permohonan ${typeLabel} untuk ${request.student.name} akan dibatalkan dan tidak berlaku.`,
      noteLabel: "Catatan (opsional)",
      submitLabel: "Batalkan permohonan",
      successMessage: "Permohonan berhasil dibatalkan.",
      destructive: true,
    },
    approve: {
      title: "Setujui permohonan berhenti?",
      description: `Permohonan ${typeLabel} untuk ${request.student.name} akan disetujui dan efek jadwal diterapkan.`,
      noteLabel: "Catatan (opsional)",
      submitLabel: "Setujui permohonan",
      successMessage: "Permohonan berhasil disetujui.",
      destructive: false,
    },
    revoke: {
      title: "Cabut permohonan?",
      description: `Permohonan ${typeLabel} untuk ${request.student.name} akan dicabut sebelum masa berlakunya. Wajib isi alasan pencabutan.`,
      noteLabel: "Alasan pencabutan",
      submitLabel: "Cabut permohonan",
      successMessage: "Permohonan berhasil dicabut.",
      destructive: true,
    },
  }[action]

  const mutation = useMutation({
    mutationFn: (value: string) => {
      switch (action) {
        case "accept":
          return acceptLessonRequest(request.id, value || undefined)
        case "reject":
          return rejectLessonRequest(request.id, value)
        case "cancel":
          return cancelLessonRequest(request.id, value || undefined)
        case "approve":
          return approveLessonRequest(request.id, value || undefined)
        case "revoke":
          return revokeLessonRequest(request.id, value)
      }
    },
    onSuccess: (detail) => {
      toast.success(config.successMessage)
      syncLessonRequestCaches(queryClient, detail)
      onClose()
    },
    onError: (mutationError) => {
      setServerError(getErrorMessage(mutationError))
      if (mutationError instanceof ApiError && mutationError.status === 409) {
        void queryClient.invalidateQueries({
          queryKey: lessonRequestQuery(request.id).queryKey,
        })
      }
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{config.title}</DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)
            const trimmed = note.trim()
            if (requiresNote && trimmed.length < 1) {
              setError(`${config.noteLabel} wajib diisi.`)
              return
            }
            if (trimmed.length > 1000) {
              setError("Catatan maksimal 1000 karakter.")
              return
            }
            mutation.mutate(trimmed)
          }}
        >
          <Field data-invalid={Boolean(error)}>
            <FieldLabel htmlFor="lesson-request-note">
              {config.noteLabel}
            </FieldLabel>
            <Textarea
              id="lesson-request-note"
              value={note}
              maxLength={1000}
              disabled={mutation.isPending}
              aria-invalid={Boolean(error)}
              placeholder={
                requiresNote
                  ? "Tuliskan alasan..."
                  : "Tambahkan catatan bila diperlukan"
              }
              onChange={(event) => {
                setNote(event.target.value)
                setError(null)
                setServerError(null)
              }}
            />
            {error ? <FieldError>{error}</FieldError> : null}
            {serverError ? <FieldError>{serverError}</FieldError> : null}
          </Field>
          <DialogFooter>
            <DialogClose
              render={<Button variant="outline" disabled={mutation.isPending} />}
            >
              Batal
            </DialogClose>
            <Button
              type="submit"
              variant={config.destructive ? "destructive" : "default"}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Memproses..." : config.submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function CounterOfferDialog({
  request,
  viewerRole,
  onClose,
}: {
  request: LessonRequestDetail
  viewerRole: UserRole
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const today = todayUtcDateOnly()
  const [changeMode, setChangeMode] = useState<ScheduleChangeMode>(
    request.changeMode ?? "TEMPORARY"
  )
  const [newDayOfWeek, setNewDayOfWeek] = useState(
    String(request.newDayOfWeek ?? request.scheduleSlot.dayOfWeek)
  )
  const [newStartTime, setNewStartTime] = useState(
    request.newStartTime ?? request.scheduleSlot.startTime
  )
  const [effectiveFrom, setEffectiveFrom] = useState(
    request.effectiveFrom ?? today
  )
  const [effectiveTo, setEffectiveTo] = useState(request.effectiveTo ?? "")
  const [startDate, setStartDate] = useState(request.effectiveFrom ?? today)
  const [endDate, setEndDate] = useState(request.effectiveTo ?? "")
  const [leaveAction, setLeaveAction] = useState<LeaveChangeAction>(
    request.leaveChangeAction ?? "SHORTEN"
  )
  const [newEndDate, setNewEndDate] = useState(request.effectiveTo ?? "")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const dayItems = Object.fromEntries(
    Object.entries(dayOfWeekLabels).map(([value, label]) => [value, label])
  )
  const modeItems = scheduleChangeModeLabels
  const leaveActionItems = leaveChangeActionLabels
  const endTime = computeEndTimeLabel(
    newStartTime,
    request.scheduleSlot.startTime,
    request.scheduleSlot.endTime
  )
  const typeLabel = getLessonRequestTypeLabel(request.type, viewerRole)

  const mutation = useMutation({
    mutationFn: (input: CounterOfferInput) =>
      counterOfferLessonRequest(request.id, input),
    onSuccess: (detail) => {
      toast.success("Counter-offer berhasil dikirim.")
      syncLessonRequestCaches(queryClient, detail)
      onClose()
    },
    onError: (mutationError) => {
      setServerError(getErrorMessage(mutationError))
      if (mutationError instanceof ApiError && mutationError.status === 409) {
        void queryClient.invalidateQueries({
          queryKey: lessonRequestQuery(request.id).queryKey,
        })
      }
    },
  })

  function buildInput(): CounterOfferInput | null {
    const trimmedNote = note.trim()
    if (trimmedNote.length > 1000) {
      setError("Catatan maksimal 1000 karakter.")
      return null
    }

    if (request.type === "SCHEDULE_CHANGE") {
      if (!timePattern.test(newStartTime)) {
        setError("Jam mulai wajib diisi dengan format yang valid.")
        return null
      }
      if (!effectiveFrom) {
        setError("Tanggal mulai berlaku wajib diisi.")
        return null
      }
      if (changeMode === "TEMPORARY" && !effectiveTo) {
        setError("Tanggal selesai berlaku wajib diisi untuk perubahan sementara.")
        return null
      }
      if (changeMode === "TEMPORARY" && effectiveTo < effectiveFrom) {
        setError("Tanggal selesai tidak boleh sebelum tanggal mulai.")
        return null
      }
      if (endTime.overflow) {
        setError("Jam selesai melewati batas 24:00.")
        return null
      }
      return {
        changeMode,
        newDayOfWeek: Number(newDayOfWeek),
        newStartTime,
        effectiveFrom,
        effectiveTo: changeMode === "TEMPORARY" ? effectiveTo : undefined,
        note: trimmedNote || undefined,
      }
    }

    if (request.type === "LEAVE") {
      if (!startDate || !endDate) {
        setError("Tanggal mulai dan tanggal akhir wajib diisi.")
        return null
      }
      if (endDate < startDate) {
        setError("Tanggal akhir tidak boleh sebelum tanggal mulai.")
        return null
      }
      return {
        startDate,
        endDate,
        note: trimmedNote || undefined,
      }
    }

    if (request.type === "LEAVE_CHANGE") {
      if (leaveAction === "SHORTEN" && !newEndDate) {
        setError("Tanggal akhir baru wajib diisi untuk memperpendek cuti.")
        return null
      }
      return {
        action: leaveAction,
        newEndDate: leaveAction === "SHORTEN" ? newEndDate : undefined,
        note: trimmedNote || undefined,
      }
    }

    return null
  }

  if (request.type === "TERMINATION") {
    return null
  }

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
          <DialogTitle>Ajukan counter-offer</DialogTitle>
          <DialogDescription>
            Ajukan ketentuan baru untuk permohonan {typeLabel} atas nama{" "}
            {request.student.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-md border border-border/80 bg-muted/30 px-3 py-2.5 text-sm">
          <p className="text-xs font-medium text-muted-foreground">
            Ketentuan saat ini
          </p>
          <p className="mt-0.5">{formatRequestSummary(request)}</p>
        </div>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)
            const input = buildInput()
            if (input) {
              mutation.mutate(input)
            }
          }}
        >
          {request.type === "SCHEDULE_CHANGE" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="counter-mode">Mode perubahan</FieldLabel>
                  <Select
                    items={modeItems}
                    value={changeMode}
                    onValueChange={(value) => {
                      if (value) {
                        setChangeMode(value as ScheduleChangeMode)
                      }
                    }}
                  >
                    <SelectTrigger id="counter-mode" className="w-full">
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
                  <FieldLabel htmlFor="counter-day">Hari baru</FieldLabel>
                  <Select
                    items={dayItems}
                    value={newDayOfWeek}
                    onValueChange={(value) => {
                      if (value) {
                        setNewDayOfWeek(String(value))
                      }
                    }}
                  >
                    <SelectTrigger id="counter-day" className="w-full">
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
                  <FieldLabel htmlFor="counter-start">Jam mulai</FieldLabel>
                  <Input
                    id="counter-start"
                    type="time"
                    value={newStartTime}
                    onChange={(event) => {
                      setNewStartTime(event.target.value)
                      setError(null)
                    }}
                  />
                </Field>
                <Field data-invalid={endTime.overflow}>
                  <FieldLabel htmlFor="counter-end">
                    Jam selesai (otomatis)
                  </FieldLabel>
                  <Input
                    id="counter-end"
                    type="time"
                    value={endTime.value}
                    readOnly
                    tabIndex={-1}
                    className="bg-muted/50 text-muted-foreground focus-visible:ring-0"
                  />
                  {endTime.overflow ? (
                    <FieldError>Jam selesai melewati batas 24:00.</FieldError>
                  ) : null}
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="counter-from">Berlaku mulai</FieldLabel>
                  <Input
                    id="counter-from"
                    type="date"
                    min={today}
                    value={effectiveFrom}
                    onChange={(event) => setEffectiveFrom(event.target.value)}
                  />
                </Field>
                {changeMode === "TEMPORARY" ? (
                  <Field>
                    <FieldLabel htmlFor="counter-to">Berlaku sampai</FieldLabel>
                    <Input
                      id="counter-to"
                      type="date"
                      min={effectiveFrom || today}
                      value={effectiveTo}
                      onChange={(event) => setEffectiveTo(event.target.value)}
                    />
                  </Field>
                ) : (
                  <p className="self-end pb-2 text-sm text-muted-foreground">
                    Perubahan permanen berlaku seterusnya.
                  </p>
                )}
              </div>
            </>
          ) : null}

          {request.type === "LEAVE" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="counter-start-date">Tanggal mulai</FieldLabel>
                <Input
                  id="counter-start-date"
                  type="date"
                  min={today}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="counter-end-date">Tanggal akhir</FieldLabel>
                <Input
                  id="counter-end-date"
                  type="date"
                  min={startDate || today}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </Field>
            </div>
          ) : null}

          {request.type === "LEAVE_CHANGE" ? (
            <>
              <Field>
                <FieldLabel htmlFor="counter-leave-action">Tindakan</FieldLabel>
                <Select
                  items={leaveActionItems}
                  value={leaveAction}
                  onValueChange={(value) => {
                    if (value) {
                      setLeaveAction(value as LeaveChangeAction)
                    }
                  }}
                >
                  <SelectTrigger id="counter-leave-action" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {Object.entries(leaveChangeActionLabels).map(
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
              {leaveAction === "SHORTEN" ? (
                <Field>
                  <FieldLabel htmlFor="counter-new-end">
                    Tanggal akhir baru
                  </FieldLabel>
                  <Input
                    id="counter-new-end"
                    type="date"
                    min={today}
                    value={newEndDate}
                    onChange={(event) => setNewEndDate(event.target.value)}
                  />
                </Field>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Cuti akan dibatalkan pada tanggal persetujuan.
                </p>
              )}
            </>
          ) : null}

          <Field>
            <FieldLabel htmlFor="counter-note">Catatan (opsional)</FieldLabel>
            <Textarea
              id="counter-note"
              value={note}
              maxLength={1000}
              onChange={(event) => {
                setNote(event.target.value)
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
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Mengirim..." : "Kirim counter-offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
