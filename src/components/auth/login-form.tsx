import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/auth/password-input"
import { login } from "@/lib/api"
import { getSafeRedirect } from "@/lib/auth"
import { getErrorMessage } from "@/lib/http"
import { beginFreshSession } from "@/lib/offline/session"
import { sessionQuery, type Session } from "@/lib/queries"
import { loginSchema, mapZodErrors } from "@/lib/schemas/auth"

export function LoginForm({
  redirect,
  className,
  ...props
}: React.ComponentProps<"form"> & { redirect?: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [values, setValues] = useState({ identifier: "", password: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: async (data) => {
      await beginFreshSession(queryClient)
      queryClient.setQueryData<Session>(sessionQuery.queryKey, {
        user: data.user,
      })
      void navigate({ href: getSafeRedirect(redirect), replace: true })
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField(field: keyof typeof values, value: string) {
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
    <form
      className={cn("flex flex-col gap-6", className)}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setServerError(null)

        const result = loginSchema.safeParse(values)
        if (!result.success) {
          setErrors(mapZodErrors(result.error))
          return
        }

        setErrors({})
        mutation.mutate(result.data)
      }}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Masuk ke akun</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Masukkan email atau nomor telepon untuk melanjutkan.
          </p>
        </div>
        <Field data-invalid={Boolean(errors.identifier)}>
          <FieldLabel htmlFor="identifier">Email atau nomor telepon</FieldLabel>
          <Input
            id="identifier"
            name="identifier"
            autoComplete="username"
            placeholder="nama@example.com"
            value={values.identifier}
            aria-invalid={Boolean(errors.identifier)}
            onChange={(event) => updateField("identifier", event.target.value)}
          />
          {errors.identifier ? (
            <FieldError>{errors.identifier}</FieldError>
          ) : null}
        </Field>
        <Field data-invalid={Boolean(errors.password)}>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Link
              to="/auth/forgot-password"
              className="ml-auto text-sm underline-offset-4 hover:underline"
            >
              Lupa password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            value={values.password}
            aria-invalid={Boolean(errors.password)}
            onChange={(event) => updateField("password", event.target.value)}
          />
          {errors.password ? <FieldError>{errors.password}</FieldError> : null}
        </Field>
        <Field>
          {serverError ? <FieldError>{serverError}</FieldError> : null}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Memproses..." : "Login"}
          </Button>
          <FieldDescription className="text-center">
            Belum punya akun?{" "}
            <Link to="/auth/signup" search={{ redirect }}>
              Daftar
            </Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
