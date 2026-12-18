import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { StarRatingInput } from "@/components/sessions/session-rating-input"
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
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/http"
import {
  rateSession,
  SESSION_RATING_COMMENT_MAX_LENGTH,
  type LessonSession,
} from "@/lib/sessions"

export function SessionRatingDialog({
  session,
  onClose,
}: {
  session: LessonSession
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const isEdit = session.parentRating !== null
  const [rating, setRating] = useState<number | null>(session.parentRating)
  const [comment, setComment] = useState(session.parentRatingComment ?? "")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: { rating: number; comment?: string }) =>
      rateSession(session.id, input),
    onSuccess: () => {
      toast.success(
        isEdit
          ? "Rating sesi berhasil diperbarui."
          : "Rating sesi berhasil disimpan."
      )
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
          <DialogTitle>
            {isEdit ? "Ubah rating sesi" : "Beri rating sesi"}
          </DialogTitle>
          {isEdit ? (
            <DialogDescription>
              Perubahan hanya dapat dilakukan satu kali dalam 7 hari sejak
              rating pertama diisi.
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)

            if (rating === null) {
              setError("Pilih jumlah bintang terlebih dahulu.")
              return
            }
            const trimmedComment = comment.trim()
            if (trimmedComment.length > SESSION_RATING_COMMENT_MAX_LENGTH) {
              setError(
                `Pesan maksimal ${SESSION_RATING_COMMENT_MAX_LENGTH} karakter.`
              )
              return
            }
            mutation.mutate({
              rating,
              comment: trimmedComment || undefined,
            })
          }}
        >
          <FieldGroup>
            <Field>
              <StarRatingInput
                value={rating}
                onChange={setRating}
                disabled={mutation.isPending}
              />
              <FieldDescription>
                Klik bintang yang sama untuk mengosongkan.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="session-rating-comment">
                Pesan (opsional)
              </FieldLabel>
              <Textarea
                id="session-rating-comment"
                value={comment}
                maxLength={SESSION_RATING_COMMENT_MAX_LENGTH}
                disabled={mutation.isPending}
                placeholder="Tambahkan catatan untuk sesi ini"
                onChange={(event) => setComment(event.target.value)}
              />
              <p className="text-right text-xs text-muted-foreground tabular-nums">
                {comment.length}/{SESSION_RATING_COMMENT_MAX_LENGTH}
              </p>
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
              {mutation.isPending
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan perubahan"
                  : "Simpan rating"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
