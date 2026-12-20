import { useEffect, useMemo, useState } from "react"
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { DatePicker } from "@/components/ui/date-picker"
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
import { getErrorMessage } from "@/lib/http"
import { resolveSlotSchedule, type ScheduleSlotItem } from "@/lib/schedules"
import { todayUtcDateOnly } from "@/lib/utils"
import {
  attendanceStatusLabels,
  submitAttendance,
  type AttendanceOutcome,
  type LessonSession,
} from "@/lib/sessions"

const OUTCOMES: AttendanceOutcome[] = ["PRESENT", "ABSENT", "CANCELLED"]
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]

function formatDateOnly(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function latestDateForDay(dayOfWeek: number) {
  const today = new Date()
  const todayDay = today.getDay() === 0 ? 7 : today.getDay()
  let diff = todayDay - dayOfWeek
  if (diff < 0) {
    diff += 7
  }
  const target = new Date(today)
  target.setDate(today.getDate() - diff)
  return formatDateOnly(target)
}

export function AttendanceFormDialog({
  slot,
  onClose,
  onCreated,
}: {
  slot: ScheduleSlotItem
  onClose: () => void
  onCreated: (session: LessonSession) => void
}) {
  const queryClient = useQueryClient()
  const todayPattern = resolveSlotSchedule(slot, todayUtcDateOnly())
  const effectiveDay = todayPattern.blocked
    ? slot.dayOfWeek
    : todayPattern.dayOfWeek
  const effectiveStart = todayPattern.blocked
    ? slot.startTime
    : todayPattern.startTime
  const effectiveEnd = todayPattern.blocked
    ? slot.endTime
    : todayPattern.endTime
  const [sessionDate, setSessionDate] = useState(() =>
    latestDateForDay(effectiveDay)
  )
  const [status, setStatus] = useState<AttendanceOutcome>("PRESENT")
  const [material, setMaterial] = useState("")
  const [photo, setPhoto] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const previewUrl = useMemo(
    () => (photo ? URL.createObjectURL(photo) : null),
    [photo]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const items = Object.fromEntries(
    OUTCOMES.map((outcome) => [outcome, attendanceStatusLabels[outcome]])
  )

  const mutation = useMutation({
    mutationFn: () =>
      submitAttendance(slot.id, {
        sessionDate,
        status,
        material,
        photo,
      }),
    onSuccess: (created) => {
      toast.success("Absensi sesi berhasil dicatat.")
      void queryClient.invalidateQueries({ queryKey: ["schedules"] })
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
      onCreated(created)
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
          <DialogTitle>Catat absensi sesi</DialogTitle>
          <DialogDescription>
            {slot.student.name} · {slot.tutor.name} · {effectiveStart}–
            {effectiveEnd}
            {todayPattern.blocked === false && todayPattern.adjustment
              ? " · mengikuti penyesuaian jadwal"
              : ""}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)
            if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
              setError("Tanggal sesi wajib diisi.")
              return
            }
            if (status === "PRESENT" && !material.trim()) {
              setError("Materi wajib diisi untuk sesi terlaksana.")
              return
            }
            if (status === "PRESENT" && !photo) {
              setError("Foto dokumentasi wajib diunggah.")
              return
            }
            if (photo) {
              if (!ALLOWED_PHOTO_TYPES.includes(photo.type)) {
                setError("Format foto harus JPEG, PNG, atau WebP.")
                return
              }
              if (photo.size > MAX_PHOTO_BYTES) {
                setError("Ukuran foto maksimal 5 MB.")
                return
              }
            }
            mutation.mutate()
          }}
        >
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="attendance-date">Tanggal sesi</FieldLabel>
                <DatePicker
                  id="attendance-date"
                  value={sessionDate}
                  onChange={setSessionDate}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="attendance-outcome">
                  Status kehadiran
                </FieldLabel>
                <Select
                  items={items}
                  value={status}
                  onValueChange={(value) =>
                    setStatus(String(value) as AttendanceOutcome)
                  }
                >
                  <SelectTrigger id="attendance-outcome" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {OUTCOMES.map((outcome) => (
                        <SelectItem key={outcome} value={outcome}>
                          {attendanceStatusLabels[outcome]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {status === "PRESENT" ? (
              <>
                <Field>
                  <FieldLabel htmlFor="attendance-material">Materi</FieldLabel>
                  <Textarea
                    id="attendance-material"
                    value={material}
                    placeholder="Materi yang dibahas pada sesi ini"
                    onChange={(event) => setMaterial(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="attendance-photo">
                    Foto dokumentasi
                  </FieldLabel>
                  <FieldDescription>
                    Wajib satu foto, maksimal 5 MB (JPEG, PNG, atau WebP).
                  </FieldDescription>
                  <Input
                    id="attendance-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      setPhoto(event.target.files?.[0] ?? null)
                    }
                  />
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Pratinjau foto dokumentasi"
                      className="mt-2 max-h-48 w-full rounded-md border object-contain"
                    />
                  ) : null}
                </Field>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Sesi tidak terlaksana tidak memerlukan materi maupun foto.
              </p>
            )}
          </FieldGroup>

          {error ? <FieldError>{error}</FieldError> : null}
          {serverError ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {serverError}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose
              render={
                <Button variant="outline" disabled={mutation.isPending} />
              }
            >
              Batal
            </DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Menyimpan..." : "Simpan absensi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
