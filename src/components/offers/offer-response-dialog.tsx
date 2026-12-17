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
import { acceptOffer, rejectOffer, type OfferSummary } from "@/lib/offers"

export function OfferResponseDialog({
  offer,
  action,
  onClose,
}: {
  offer: Pick<OfferSummary, "id" | "studentName">
  action: "accept" | "reject"
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState<string | null>(null)
  const isAccept = action === "accept"

  const mutation = useMutation({
    mutationFn: () =>
      isAccept ? acceptOffer(offer.id) : rejectOffer(offer.id),
    onSuccess: () => {
      toast.success(
        isAccept
          ? `Tawaran untuk ${offer.studentName} berhasil diterima.`
          : `Tawaran untuk ${offer.studentName} ditolak.`
      )
      void queryClient.invalidateQueries({ queryKey: ["offers"] })
      void queryClient.invalidateQueries({ queryKey: ["assignments"] })
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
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
            {isAccept ? "Terima tawaran siswa?" : "Tolak tawaran siswa?"}
          </DialogTitle>
          <DialogDescription>
            {isAccept
              ? `Anda akan ditugaskan sebagai tutor untuk ${offer.studentName}.`
              : `Tawaran untuk ${offer.studentName} akan ditutup dan Admin dapat menawarkan ke tutor lain.`}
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
            variant={isAccept ? "default" : "destructive"}
            disabled={mutation.isPending}
            onClick={() => {
              setServerError(null)
              mutation.mutate()
            }}
          >
            {mutation.isPending
              ? "Memproses..."
              : isAccept
                ? "Terima tawaran"
                : "Tolak tawaran"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
