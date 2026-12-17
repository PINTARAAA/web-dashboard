import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { PasswordInput } from "@/components/auth/password-input"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import type { UserRole } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { mapZodErrors } from "@/lib/schemas/auth"
import { createUserSchema, type CreateUserValues } from "@/lib/schemas/users"
import { createUser } from "@/lib/users"

const roleLabels: Record<UserRole, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  PARENT: "Wali Murid",
}

const initialValues: CreateUserValues = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "TUTOR",
}

export function CreateUserSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<CreateUserValues>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      toast.success("Pengguna berhasil dibuat.")
      void queryClient.invalidateQueries({ queryKey: ["users"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField<K extends keyof CreateUserValues>(
    field: K,
    value: CreateUserValues[K]
  ) {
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Tambah pengguna</SheetTitle>
          <SheetDescription>
            Buat akun baru untuk admin, tutor, atau wali murid.
          </SheetDescription>
        </SheetHeader>
        <form
          className="flex min-h-0 flex-1 flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)

            const result = createUserSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate({
              name: result.data.name,
              email: result.data.email || undefined,
              phone: result.data.phone || undefined,
              password: result.data.password,
              role: result.data.role,
            })
          }}
        >
          <div className="grid flex-1 auto-rows-min gap-6 overflow-y-auto px-4">
            <FieldGroup>
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="create-user-name">Nama</FieldLabel>
                <Input
                  id="create-user-name"
                  value={values.name}
                  aria-invalid={Boolean(errors.name)}
                  onChange={(event) => updateField("name", event.target.value)}
                />
                {errors.name ? <FieldError>{errors.name}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.email)}>
                <FieldLabel htmlFor="create-user-email">
                  Email (opsional)
                </FieldLabel>
                <Input
                  id="create-user-email"
                  type="email"
                  value={values.email}
                  aria-invalid={Boolean(errors.email)}
                  onChange={(event) => updateField("email", event.target.value)}
                />
                {errors.email ? <FieldError>{errors.email}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.phone)}>
                <FieldLabel htmlFor="create-user-phone">
                  Nomor telepon (opsional)
                </FieldLabel>
                <Input
                  id="create-user-phone"
                  type="tel"
                  placeholder="+628123456789"
                  value={values.phone}
                  aria-invalid={Boolean(errors.phone)}
                  onChange={(event) => updateField("phone", event.target.value)}
                />
                {errors.phone ? <FieldError>{errors.phone}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.password)}>
                <FieldLabel htmlFor="create-user-password">Password</FieldLabel>
                <PasswordInput
                  id="create-user-password"
                  autoComplete="new-password"
                  value={values.password}
                  aria-invalid={Boolean(errors.password)}
                  onChange={(event) =>
                    updateField("password", event.target.value)
                  }
                />
                {errors.password ? (
                  <FieldError>{errors.password}</FieldError>
                ) : null}
              </Field>
              <Field>
                <FieldLabel htmlFor="create-user-role">Peran</FieldLabel>
                <Select
                  items={roleLabels}
                  value={values.role}
                  onValueChange={(value) => {
                    if (value) {
                      updateField("role", String(value) as UserRole)
                    }
                  }}
                >
                  <SelectTrigger id="create-user-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(Object.keys(roleLabels) as UserRole[]).map((role) => (
                        <SelectItem key={role} value={role}>
                          {roleLabels[role]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              {serverError ? <FieldError>{serverError}</FieldError> : null}
            </FieldGroup>
          </div>
          <SheetFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Menyimpan..." : "Buat pengguna"}
            </Button>
            <SheetClose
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
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
