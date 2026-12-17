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
import type { UserRole } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import {
  attendanceStatusLabels,
  updateSessionAttendance,
  type AttendanceStatus,
  type LessonSession,
} from "@/lib/sessions"

const ALL_ATTENDANCE_STATUSES: AttendanceStatus[] = [
  "COMPLETED",
  "ABSENT",
  "CANCELLED",
]

export function AttendanceDialog({
  session,
  role,
  onClose,
}: {
  session: LessonSession
  role: UserRole
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const options = useMemo(() => {
    if (session.status === "SCHEDULED") {
      return ALL_ATTENDANCE_STATUSES
    }
    return ALL_ATTENDANCE_STATUSES.filter(
      (status) => status !== session.status
    )
  }, [session.status])

  const [selected, setSelected] = useState<AttendanceStatus>(options[0])
  const [serverError, setServerError] = useState<string | null>(null)
  const items = Object.fromEntries(
    options.map((status) => [status, attendanceStatusLabels[status]])
  )

  const mutation = useMutation({
    mutationFn: (status: AttendanceStatus) =>
      updateSessionAttendance(session.id, status),
    onSuccess: (updated) => {
      toast.success(
        `Status sesi diperbarui menjadi ${attendanceStatusLabels[updated.status as AttendanceStatus]}.`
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
          <DialogTitle>
            {session.status === "SCHEDULED"
              ? "Catat kehadiran sesi"
              : "Koreksi status sesi"}
          </DialogTitle>
          <DialogDescription>
            Sesi {session.studentName} pada {session.sessionDate} pukul{" "}
            {session.startTime}. Hanya sesi berstatus Terlaksana yang
            ditagihkan dan menghasilkan honor.
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="attendance-status">Status kehadiran</FieldLabel>
          <Select
            items={items}
            value={selected}
            onValueChange={(value) =>
              setSelected(String(value) as AttendanceStatus)
            }
          >
            <SelectTrigger id="attendance-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {options.map((status) => (
                  <SelectItem key={status} value={status}>
                    {attendanceStatusLabels[status]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        {role === "ADMIN" && session.status !== "SCHEDULED" ? (
          <p className="text-sm text-muted-foreground">
            Sebagai Admin, Anda dapat mengoreksi status sesi yang sudah
            tercatat.
          </p>
        ) : null}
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
