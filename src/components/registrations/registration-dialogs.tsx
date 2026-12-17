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
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/http"
import {
  registrationQuery,
  rejectRegistration,
  resubmitRegistration,
  verifyRegistration,
  type RegistrationDetail,
} from "@/lib/registrations"

export type RegistrationDialogTarget = {
  id: string
  studentName: string
}

function updateRegistrationCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  detail: RegistrationDetail
) {
  queryClient.setQueryData(registrationQuery(detail.id).queryKey, detail)
  void queryClient.invalidateQueries({ queryKey: ["registrations"] })
}

export function VerifyRegistrationDialog({
  registration,
  onClose,
}: {
  registration: RegistrationDialogTarget
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => verifyRegistration(registration.id),
    onSuccess: (detail) => {
      toast.success("Pendaftaran berhasil diverifikasi.")
      updateRegistrationCaches(queryClient, detail)
      onClose()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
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
          <DialogTitle>Verifikasi pendaftaran?</DialogTitle>
          <DialogDescription>
            Pendaftaran {registration.studentName} akan berstatus terverifikasi
            dan siap masuk ke tahap pencocokan tutor.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Memproses..." : "Verifikasi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RejectRegistrationDialog({
  registration,
  onClose,
}: {
  registration: RegistrationDialogTarget
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (value: string) => rejectRegistration(registration.id, value),
    onSuccess: (detail) => {
      toast.success("Pendaftaran berhasil ditolak.")
      updateRegistrationCaches(queryClient, detail)
      onClose()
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
          <DialogTitle>Tolak pendaftaran</DialogTitle>
          <DialogDescription>
            Jelaskan alasan penolakan untuk {registration.studentName}.
            Wali murid dapat memperbaiki data dan mengajukan ulang.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)
            const trimmed = reason.trim()
            if (trimmed.length < 1) {
              setError("Alasan penolakan wajib diisi.")
              return
            }
            if (trimmed.length > 1000) {
              setError("Alasan penolakan maksimal 1000 karakter.")
              return
            }
            setError(null)
            mutation.mutate(trimmed)
          }}
        >
          <Field data-invalid={Boolean(error)}>
            <FieldLabel htmlFor="reject-reason">Alasan penolakan</FieldLabel>
            <Textarea
              id="reject-reason"
              value={reason}
              disabled={mutation.isPending}
              maxLength={1000}
              aria-invalid={Boolean(error)}
              onChange={(event) => {
                setReason(event.target.value)
                setError(null)
                setServerError(null)
              }}
            />
            {error ? <FieldError>{error}</FieldError> : null}
            {serverError ? <FieldError>{serverError}</FieldError> : null}
          </Field>
          <DialogFooter>
            <DialogClose
              render={
                <Button variant="outline" disabled={mutation.isPending} />
              }
            >
              Batal
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Memproses..." : "Tolak pendaftaran"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ResubmitRegistrationDialog({
  registration,
  onClose,
}: {
  registration: RegistrationDialogTarget
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => resubmitRegistration(registration.id),
    onSuccess: (detail) => {
      toast.success("Pendaftaran berhasil diajukan ulang.")
      updateRegistrationCaches(queryClient, detail)
      onClose()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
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
          <DialogTitle>Ajukan ulang pendaftaran?</DialogTitle>
          <DialogDescription>
            Pendaftaran {registration.studentName} akan kembali berstatus
            menunggu verifikasi. Alasan penolakan sebelumnya akan dihapus.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Memproses..." : "Ajukan ulang"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
