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
import { register } from "@/lib/api"
import { getSafeRedirect } from "@/lib/auth"
import { getErrorMessage } from "@/lib/http"
import { beginFreshSession } from "@/lib/offline/session"
import { sessionQuery, type Session } from "@/lib/queries"
import { mapZodErrors, signupSchema } from "@/lib/schemas/auth"

export function SignupForm({
  redirect,
  className,
  ...props
}: React.ComponentProps<"form"> & { redirect?: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: register,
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
      const next = { ...previous }
      delete next[field]
      if (field === "email" || field === "phone") {
        delete next.email
      }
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

        const result = signupSchema.safeParse(values)
        if (!result.success) {
          setErrors(mapZodErrors(result.error))
          return
        }

        setErrors({})
        const { name, email, phone, password } = result.data
        mutation.mutate({
          name,
          email,
          phone,
          password,
        })
      }}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Buat akun</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Isi data berikut untuk membuat akun.
          </p>
        </div>
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="name">Nama lengkap</FieldLabel>
          <Input
            id="name"
            name="name"
            type="text"
            placeholder="Nama lengkap"
            autoComplete="name"
            value={values.name}
            aria-invalid={Boolean(errors.name)}
            className="bg-background"
            onChange={(event) => updateField("name", event.target.value)}
          />
          {errors.name ? <FieldError>{errors.name}</FieldError> : null}
        </Field>
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="m@example.com"
            autoComplete="email"
            value={values.email}
            aria-invalid={Boolean(errors.email)}
            className="bg-background"
            onChange={(event) => updateField("email", event.target.value)}
          />
          {errors.email ? <FieldError>{errors.email}</FieldError> : null}
        </Field>
        <Field data-invalid={Boolean(errors.phone)}>
          <FieldLabel htmlFor="phone">Nomor telepon</FieldLabel>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            placeholder="+628123456789"
            autoComplete="tel"
            value={values.phone}
            aria-invalid={Boolean(errors.phone)}
            className="bg-background"
            onChange={(event) => updateField("phone", event.target.value)}
          />
          {errors.phone ? <FieldError>{errors.phone}</FieldError> : null}
        </Field>
        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            value={values.password}
            aria-invalid={Boolean(errors.password)}
            className="bg-background"
            onChange={(event) => updateField("password", event.target.value)}
          />
          {errors.password ? <FieldError>{errors.password}</FieldError> : null}
        </Field>
        <Field data-invalid={Boolean(errors.confirmPassword)}>
          <FieldLabel htmlFor="confirm-password">
            Konfirmasi password
          </FieldLabel>
          <PasswordInput
            id="confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            value={values.confirmPassword}
            aria-invalid={Boolean(errors.confirmPassword)}
            className="bg-background"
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
            {mutation.isPending ? "Memproses..." : "Buat akun"}
          </Button>
          <FieldDescription className="px-6 text-center">
            Sudah punya akun?{" "}
            <Link to="/auth/login" search={{ redirect }}>
              Masuk
            </Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
