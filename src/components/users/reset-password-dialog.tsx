import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { PasswordInput } from "@/components/auth/password-input"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { PublicUser } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { mapZodErrors } from "@/lib/schemas/auth"
import {
  resetUserPasswordSchema,
  type ResetUserPasswordValues,
} from "@/lib/schemas/users"
import { resetUserPassword } from "@/lib/users"

const initialValues: ResetUserPasswordValues = {
  newPassword: "",
  confirmPassword: "",
}

export function ResetPasswordDialog({
  user,
  onOpenChange,
}: {
  user: PublicUser
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<ResetUserPasswordValues>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (newPassword: string) =>
      resetUserPassword(user.id, newPassword),
    onSuccess: () => {
      toast.success(
        "Password berhasil direset. Semua sesi pengguna telah dicabut."
      )
      void queryClient.invalidateQueries({ queryKey: ["users"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField(field: keyof ResetUserPasswordValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => {
      if (!previous[field]) {
        return previous
      }
      const next = { ...previous }
      delete next[field]
      return next
    })
    setServerError(null)
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            Atur password baru untuk {user.name}. Semua sesi aktif pengguna akan
            dicabut setelah password direset.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)

            const result = resetUserPasswordSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate(result.data.newPassword)
          }}
        >
          <div className="grid auto-rows-min gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(errors.newPassword)}>
                <FieldLabel htmlFor="reset-user-password">
                  Password baru
                </FieldLabel>
                <PasswordInput
                  id="reset-user-password"
                  autoComplete="new-password"
                  value={values.newPassword}
                  aria-invalid={Boolean(errors.newPassword)}
                  onChange={(event) =>
                    updateField("newPassword", event.target.value)
                  }
                />
                <FieldDescription>
                  Minimal 8 karakter dan maksimal 72 karakter.
                </FieldDescription>
                {errors.newPassword ? (
                  <FieldError>{errors.newPassword}</FieldError>
                ) : null}
              </Field>
              <Field data-invalid={Boolean(errors.confirmPassword)}>
                <FieldLabel htmlFor="reset-user-password-confirm">
                  Konfirmasi password baru
                </FieldLabel>
                <PasswordInput
                  id="reset-user-password-confirm"
                  autoComplete="new-password"
                  value={values.confirmPassword}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  onChange={(event) =>
                    updateField("confirmPassword", event.target.value)
                  }
                />
                {errors.confirmPassword ? (
                  <FieldError>{errors.confirmPassword}</FieldError>
                ) : null}
              </Field>
              {serverError ? <FieldError>{serverError}</FieldError> : null}
            </FieldGroup>
          </div>
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  variant="outline"
                  type="button"
                  disabled={mutation.isPending}
                >
                  Batal
                </Button>
              }
            />
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Menyimpan..." : "Reset password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
