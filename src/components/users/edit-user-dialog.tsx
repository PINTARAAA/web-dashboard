import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { AvatarPicker } from "@/components/avatar-editor"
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
import { updateUserSchema, type UpdateUserValues } from "@/lib/schemas/users"
import { deleteUserAvatar, updateUser, uploadUserAvatar } from "@/lib/users"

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
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: async (input: UpdateUserValues) => {
      if (avatarFile) {
        try {
          const updated = await uploadUserAvatar(user.id, avatarFile)
          setAvatarUrl(updated.avatarUrl ?? null)
          setAvatarFile(null)
          setAvatarRemoved(false)
          void queryClient.invalidateQueries({ queryKey: ["users"] })
        } catch (error) {
          return { ok: false as const, area: "avatar" as const, error }
        }
      } else if (avatarRemoved && avatarUrl) {
        try {
          const updated = await deleteUserAvatar(user.id)
          setAvatarUrl(updated.avatarUrl ?? null)
          setAvatarRemoved(false)
          void queryClient.invalidateQueries({ queryKey: ["users"] })
        } catch (error) {
          return { ok: false as const, area: "avatar" as const, error }
        }
      }

      try {
        const updated = await updateUser(user.id, {
          name: input.name.trim(),
          email: input.email.trim() || null,
          phone: input.phone.trim() || null,
        })
        return { ok: true as const, user: updated }
      } catch (error) {
        return { ok: false as const, area: "profile" as const, error }
      }
    },
    onSuccess: (result) => {
      if (!result.ok) {
        const message = getErrorMessage(result.error)
        if (result.area === "avatar") {
          setAvatarError(message)
        } else {
          setServerError(message)
        }
        return
      }
      toast.success("Akun berhasil diperbarui.")
      void queryClient.invalidateQueries({ queryKey: ["users"] })
      onOpenChange(false)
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
          <form
            className="flex flex-col gap-6"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              setAvatarError(null)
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
              <Field>
                <FieldLabel htmlFor="edit-user-avatar">Foto profil</FieldLabel>
                <AvatarPicker
                  inputId="edit-user-avatar"
                  name={values.name || user.name}
                  avatarUrl={avatarUrl}
                  file={avatarFile}
                  removeExisting={avatarRemoved}
                  disabled={mutation.isPending}
                  error={avatarError}
                  onFileChange={(file) => {
                    setAvatarFile(file)
                    if (file) {
                      setAvatarRemoved(false)
                    }
                    setAvatarError(null)
                    setServerError(null)
                  }}
                  onRemoveExistingChange={(removed) => {
                    setAvatarRemoved(removed)
                    setAvatarError(null)
                    setServerError(null)
                  }}
                />
              </Field>
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="edit-user-name">Nama</FieldLabel>
                <Input
                  id="edit-user-name"
                  value={values.name}
                  disabled={mutation.isPending}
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
                  disabled={mutation.isPending}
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
                  disabled={mutation.isPending}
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
