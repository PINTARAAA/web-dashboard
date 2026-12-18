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
import { getErrorMessage } from "@/lib/http"
import { createOffer } from "@/lib/offers"

export function OfferDialog({
  registrationId,
  slotId,
  candidate,
  onClose,
}: {
  registrationId: string
  slotId: string
  candidate: { tutorId: string; name: string }
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => createOffer(registrationId, slotId, candidate.tutorId),
    onSuccess: () => {
      toast.success(`Tawaran dikirim ke ${candidate.name}.`)
      void queryClient.invalidateQueries({
        queryKey: ["matching", registrationId],
      })
      void queryClient.invalidateQueries({
        queryKey: ["registrations", registrationId],
      })
      void queryClient.invalidateQueries({ queryKey: ["offers"] })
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
          <DialogTitle>Kirim tawaran ke tutor?</DialogTitle>
          <DialogDescription>
            {candidate.name} akan menerima tawaran untuk mengajar siswa ini.
            Tutor dapat menerima atau menolak tawaran.
          </DialogDescription>
        </DialogHeader>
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
              mutation.mutate()
            }}
          >
            {mutation.isPending ? "Mengirim..." : "Kirim tawaran"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
