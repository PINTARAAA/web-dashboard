import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import { PasswordInput } from "@/components/auth/password-input"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { resetPassword } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import {
  mapZodErrors,
  resetPasswordSchema,
  type ResetPasswordValues,
} from "@/lib/schemas/auth"

export function ResetPasswordForm({
  token,
  className,
  ...props
}: React.ComponentProps<"form"> & { token?: string }) {
  const [values, setValues] = useState<ResetPasswordValues>({
    newPassword: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: resetPassword,
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField(field: keyof ResetPasswordValues, value: string) {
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

  if (mutation.isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)}>
        <FieldGroup>
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-bold">Password diperbarui</h1>
            <p className="text-sm text-balance text-muted-foreground">
              {mutation.data.message}
            </p>
          </div>
          <Field>
            <FieldDescription className="text-center">
              <Link to="/auth/login">Masuk ke akun</Link>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </div>
    )
  }

  if (!token) {
    return (
      <div className={cn("flex flex-col gap-6", className)}>
        <FieldGroup>
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-bold">Reset password</h1>
            <p className="text-sm text-balance text-muted-foreground">
              Tautan reset tidak valid atau sudah kedaluwarsa.
            </p>
          </div>
          <Field>
            <Button type="button" render={<Link to="/auth/forgot-password" />}>
              Minta tautan baru
            </Button>
            <FieldDescription className="text-center">
              Ingat password? <Link to="/auth/login">Masuk</Link>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </div>
    )
  }

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setServerError(null)

        const result = resetPasswordSchema.safeParse(values)
        if (!result.success) {
          setErrors(mapZodErrors(result.error))
          return
        }
        setErrors({})
        mutation.mutate({
          token,
          newPassword: result.data.newPassword,
        })
      }}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Reset password</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Masukkan password baru untuk akun Anda.
          </p>
        </div>
        <Field data-invalid={Boolean(errors.newPassword)}>
          <FieldLabel htmlFor="reset-password">Password baru</FieldLabel>
          <PasswordInput
            id="reset-password"
            name="newPassword"
            autoComplete="new-password"
            value={values.newPassword}
            aria-invalid={Boolean(errors.newPassword)}
            onChange={(event) =>
              updateField("newPassword", event.target.value)
            }
          />
          {errors.newPassword ? (
            <FieldError>{errors.newPassword}</FieldError>
          ) : null}
        </Field>
        <Field data-invalid={Boolean(errors.confirmPassword)}>
          <FieldLabel htmlFor="reset-password-confirm">
            Konfirmasi password baru
          </FieldLabel>
          <PasswordInput
            id="reset-password-confirm"
            name="confirmPassword"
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
        <Field>
          {serverError ? <FieldError>{serverError}</FieldError> : null}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Memproses..." : "Simpan password"}
          </Button>
          <FieldDescription className="text-center">
            Ingat password? <Link to="/auth/login">Masuk</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
