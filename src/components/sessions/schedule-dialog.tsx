import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Input } from "@/components/ui/input"
import { getErrorMessage } from "@/lib/http"
import {
  updateSessionSchedule,
  type LessonSession,
} from "@/lib/sessions"

export function ScheduleDialog({
  session,
  subjects,
  onClose,
}: {
  session: LessonSession
  subjects: Array<{ id: string; name: string }>
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [sessionDate, setSessionDate] = useState(session.sessionDate)
  const [startTime, setStartTime] = useState(session.startTime)
  const [subjectIds, setSubjectIds] = useState(
    session.subjects.map((subject) => subject.id)
  )
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      updateSessionSchedule(session.id, {
        sessionDate,
        startTime,
        subjectIds,
      }),
    onSuccess: () => {
      toast.success("Jadwal sesi berhasil diperbarui.")
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
      void queryClient.invalidateQueries({
        queryKey: ["sessions", "detail", session.id],
      })
      onClose()
    },
    onError: (mutationError) => {
      setServerError(getErrorMessage(mutationError))
    },
  })

  function toggleSubject(id: string, checked: boolean) {
    setSubjectIds((previous) =>
      checked
        ? [...previous, id]
        : previous.filter((subjectId) => subjectId !== id)
    )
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah jadwal sesi</DialogTitle>
          <DialogDescription>
            Perubahan hanya tersedia untuk sesi berstatus Terjadwal.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)
            if (!sessionDate) {
              setError("Tanggal sesi wajib diisi.")
              return
            }
            if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
              setError("Jam mulai harus berformat HH:mm.")
              return
            }
            if (subjectIds.length === 0) {
              setError("Pilih minimal satu mata pelajaran.")
              return
            }
            mutation.mutate()
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="session-date">Tanggal sesi</FieldLabel>
              <Input
                id="session-date"
                type="date"
                value={sessionDate}
                onChange={(event) => setSessionDate(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="session-time">Jam mulai</FieldLabel>
              <Input
                id="session-time"
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel>Mata pelajaran</FieldLabel>
              <FieldDescription>
                Pilih mapel dari pendaftaran siswa.
              </FieldDescription>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {subjects.map((subject) => {
                  const id = `schedule-subject-${subject.id}`
                  return (
                    <div key={subject.id} className="flex items-start gap-2">
                      <Checkbox
                        id={id}
                        checked={subjectIds.includes(subject.id)}
                        onCheckedChange={(checked) =>
                          toggleSubject(subject.id, checked === true)
                        }
                      />
                      <FieldLabel
                        htmlFor={id}
                        className="font-normal leading-tight"
                      >
                        {subject.name}
                      </FieldLabel>
                    </div>
                  )
                })}
              </div>
            </Field>
          </FieldGroup>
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
              {mutation.isPending ? "Menyimpan..." : "Simpan jadwal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
