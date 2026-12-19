import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { ProfileAvatarEditor } from "@/components/avatar-editor"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { PublicUser } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { mapZodErrors } from "@/lib/schemas/auth"
import {
  updateUserSchema,
  type UpdateUserValues,
} from "@/lib/schemas/users"
import {
  deleteUserAvatar,
  updateUser,
  uploadUserAvatar,
} from "@/lib/users"

export function EditUserDialog({
  user,
  onOpenChange,
}: {
  user: PublicUser
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<UpdateUserValues>({
    name: user.name,
    email: user.email ?? "",
    phone: user.phone ?? "",
  })
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: UpdateUserValues) =>
      updateUser(user.id, {
        name: input.name.trim(),
        email: input.email.trim() || null,
        phone: input.phone.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Akun berhasil diperbarui.")
      void queryClient.invalidateQueries({ queryKey: ["users"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField<K extends keyof UpdateUserValues>(
    field: K,
    value: UpdateUserValues[K]
  ) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => {
      if (!previous[field]) return previous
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
          <DialogTitle>Edit akun</DialogTitle>
          <DialogDescription>
            Perbarui foto profil, nama, email, dan nomor telepon akun.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-6">
          <FieldGroup>
            <Field>
              <FieldLabel>Foto profil</FieldLabel>
              <ProfileAvatarEditor
                name={values.name || user.name}
                avatarUrl={avatarUrl}
                onUpload={async (file) => {
                  const updated = await uploadUserAvatar(user.id, file)
                  setAvatarUrl(updated.avatarUrl)
                  void queryClient.invalidateQueries({ queryKey: ["users"] })
                  return updated
                }}
                onDelete={async () => {
                  const updated = await deleteUserAvatar(user.id)
                  setAvatarUrl(updated.avatarUrl)
                  void queryClient.invalidateQueries({ queryKey: ["users"] })
                  return updated
                }}
              />
            </Field>
          </FieldGroup>
          <form
            className="flex flex-col gap-6"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              setServerError(null)
              const result = updateUserSchema.safeParse(values)
              if (!result.success) {
                setErrors(mapZodErrors(result.error))
                return
              }
              setErrors({})
              mutation.mutate(result.data)
            }}
          >
            <FieldGroup>
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="edit-user-name">Nama</FieldLabel>
                <Input
                  id="edit-user-name"
                  value={values.name}
                  aria-invalid={Boolean(errors.name)}
                  onChange={(event) => updateField("name", event.target.value)}
                />
                {errors.name ? <FieldError>{errors.name}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.email)}>
                <FieldLabel htmlFor="edit-user-email">
                  Email (opsional)
                </FieldLabel>
                <Input
                  id="edit-user-email"
                  type="email"
                  value={values.email}
                  aria-invalid={Boolean(errors.email)}
                  onChange={(event) => updateField("email", event.target.value)}
                />
                {errors.email ? <FieldError>{errors.email}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.phone)}>
                <FieldLabel htmlFor="edit-user-phone">
                  Nomor telepon (opsional)
                </FieldLabel>
                <Input
                  id="edit-user-phone"
                  type="tel"
                  placeholder="+628123456789"
                  value={values.phone}
                  aria-invalid={Boolean(errors.phone)}
                  onChange={(event) => updateField("phone", event.target.value)}
                />
                {errors.phone ? <FieldError>{errors.phone}</FieldError> : null}
              </Field>
              {serverError ? <FieldError>{serverError}</FieldError> : null}
            </FieldGroup>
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
                {mutation.isPending ? "Menyimpan..." : "Simpan perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
