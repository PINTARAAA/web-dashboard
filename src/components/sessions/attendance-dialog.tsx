import { useMemo, useState } from "react"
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
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getErrorMessage } from "@/lib/http"
import {
  sessionStatusLabels,
  updateSessionAttendance,
  type AttendanceCorrectionStatus,
  type LessonSession,
} from "@/lib/sessions"

const CORRECTION_STATUSES: AttendanceCorrectionStatus[] = [
  "PENDING_VERIFICATION",
  "COMPLETED",
  "ABSENT",
  "CANCELLED",
]

export function AttendanceDialog({
  session,
  onClose,
}: {
  session: LessonSession
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const options = useMemo(
    () =>
      CORRECTION_STATUSES.filter((status) => status !== session.status),
    [session.status]
  )

  const [selected, setSelected] = useState<AttendanceCorrectionStatus>(
    options[0] ?? "ABSENT"
  )
  const [serverError, setServerError] = useState<string | null>(null)
  const items = Object.fromEntries(
    options.map((status) => [status, sessionStatusLabels[status]])
  )

  const mutation = useMutation({
    mutationFn: (status: AttendanceCorrectionStatus) =>
      updateSessionAttendance(session.id, status),
    onSuccess: (updated) => {
      toast.success(
        `Status sesi diperbarui menjadi ${sessionStatusLabels[updated.status]}.`
      )
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
      void queryClient.invalidateQueries({
        queryKey: ["sessions", "detail", session.id],
      })
      onClose()
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Koreksi status sesi</DialogTitle>
          <DialogDescription>
            Sesi {session.studentName} pada {session.sessionDate} pukul{" "}
            {session.startTime}. Hanya sesi berstatus Terlaksana yang
            ditagihkan dan menghasilkan honor.
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="attendance-status">Status sesi</FieldLabel>
          <Select
            items={items}
            value={selected}
            onValueChange={(value) =>
              setSelected(String(value) as AttendanceCorrectionStatus)
            }
          >
            <SelectTrigger id="attendance-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {options.map((status) => (
                  <SelectItem key={status} value={status}>
                    {sessionStatusLabels[status]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <p className="text-sm text-muted-foreground">
          Status Terlaksana hanya dapat dipilih setelah Tutor dan Wali
          memverifikasi sesi.
        </p>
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
            disabled={mutation.isPending}
            onClick={() => {
              setServerError(null)
              mutation.mutate(selected)
            }}
          >
            {mutation.isPending ? "Menyimpan..." : "Simpan status"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
