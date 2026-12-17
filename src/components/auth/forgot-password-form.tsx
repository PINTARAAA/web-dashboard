import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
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
import { forgotPassword } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { forgotPasswordSchema, mapZodErrors } from "@/lib/schemas/auth"

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const [email, setEmail] = useState("")
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: forgotPassword,
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setFieldError(null)
        setServerError(null)

        const result = forgotPasswordSchema.safeParse({ email })
        if (!result.success) {
          setFieldError(
            mapZodErrors(result.error).email ?? "Email tidak valid."
          )
          return
        }

        mutation.mutate(result.data.email)
      }}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Lupa password</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Masukkan email untuk menerima tautan reset password.
          </p>
        </div>
        <Field data-invalid={Boolean(fieldError)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="m@example.com"
            autoComplete="email"
            value={email}
            aria-invalid={Boolean(fieldError)}
            onChange={(event) => {
              setEmail(event.target.value)
              setFieldError(null)
              setServerError(null)
            }}
          />
          {fieldError ? <FieldError>{fieldError}</FieldError> : null}
        </Field>
        <Field>
          {serverError ? <FieldError>{serverError}</FieldError> : null}
          {mutation.isSuccess ? (
            <FieldDescription className="text-center">
              {mutation.data.message}
            </FieldDescription>
          ) : null}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Memproses..." : "Kirim tautan reset"}
          </Button>
          <FieldDescription className="text-center">
            Ingat password? <Link to="/auth/login">Masuk</Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
