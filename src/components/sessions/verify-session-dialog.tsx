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
  SESSION_RATING_COMMENT_MAX_LENGTH,
  verifySession,
  type LessonSession,
  type SessionRatingInput,
} from "@/lib/sessions"

export function VerifySessionDialog({
  session,
  onClose,
}: {
  session: LessonSession
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [rating, setRating] = useState<number | null>(null)
  const [comment, setComment] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: Partial<SessionRatingInput>) =>
      verifySession(session.id, input),
    onSuccess: (updated) => {
      toast.success(
        updated.status === "COMPLETED"
          ? "Sesi terverifikasi oleh Wali dan tercatat terlaksana."
          : "Verifikasi Wali tersimpan."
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
          <DialogTitle>Verifikasi sesi</DialogTitle>
          <DialogDescription>
            Konfirmasi kehadiran sesi les {session.studentName}. Rating dan
            pesan bersifat opsional.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            setServerError(null)

            const trimmedComment = comment.trim()
            if (trimmedComment && rating === null) {
              setError(
                "Pilih jumlah bintang terlebih dahulu jika ingin menulis pesan."
              )
              return
            }
            if (trimmedComment.length > SESSION_RATING_COMMENT_MAX_LENGTH) {
              setError(
                `Pesan maksimal ${SESSION_RATING_COMMENT_MAX_LENGTH} karakter.`
              )
              return
            }

            const input: Partial<SessionRatingInput> = {}
            if (rating !== null) {
              input.rating = rating
              if (trimmedComment) {
                input.comment = trimmedComment
              }
            }
            mutation.mutate(input)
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
                Opsional. Klik bintang yang sama untuk mengosongkan.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="verify-session-comment">
                Pesan (opsional)
              </FieldLabel>
              <Textarea
                id="verify-session-comment"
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
              {mutation.isPending ? "Memverifikasi..." : "Verifikasi Sesi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
