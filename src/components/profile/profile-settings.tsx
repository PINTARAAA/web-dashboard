import { useEffect, useMemo, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { PasswordInput } from "@/components/auth/password-input"
import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  changePassword,
  deleteAvatar,
  updateMe,
  uploadAvatar,
  type PublicUser,
} from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery, type Session } from "@/lib/queries"
import {
  changePasswordSchema,
  mapZodErrors,
  profileSchema,
} from "@/lib/schemas/auth"

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"]

function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="grid grid-cols-1 gap-8 py-10 md:grid-cols-12 md:gap-10">
      <div className="md:col-span-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="md:col-span-8">{children}</div>
    </section>
  )
}

function ProfileSection({ user }: { user: PublicUser }) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(user.name)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : null),
    [selectedFile]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  function applyUser(updated: PublicUser) {
    queryClient.setQueryData<Session>(sessionQuery.queryKey, {
      user: updated,
    })
  }

  function clearSelectedFile() {
    setSelectedFile(null)
    setPhotoError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const saveMutation = useMutation({
    mutationFn: async (trimmedName: string) => {
      let updated = user
      if (selectedFile) {
        updated = await uploadAvatar(selectedFile)
        applyUser(updated)
      }
      if (trimmedName !== updated.name) {
        updated = await updateMe({ name: trimmedName })
        applyUser(updated)
      }
      return updated
    },
    onSuccess: (updated) => {
      applyUser(updated)
      clearSelectedFile()
      setFieldError(null)
      setServerError(null)
      toast.success("Profil berhasil diperbarui.")
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAvatar,
    onSuccess: (updated) => {
      applyUser(updated)
      clearSelectedFile()
      setServerError(null)
      toast.success("Foto profil berhasil dihapus.")
    },
    onError: (error) => {
      setPhotoError(getErrorMessage(error))
    },
  })

  const isPending = saveMutation.isPending || deleteMutation.isPending

  return (
    <FormSection
      title="Profil"
      description="Perbarui foto dan nama yang ditampilkan pada akun Anda."
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          setFieldError(null)
          setServerError(null)

          const result = profileSchema.safeParse({ name })
          if (!result.success) {
            setFieldError(
              mapZodErrors(result.error).name ?? "Nama tidak valid."
            )
            return
          }
          saveMutation.mutate(result.data.name)
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="profile-photo">Foto profil</FieldLabel>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                previewUrl={previewUrl}
                size="lg"
                className="size-20"
              />
              <div className="flex flex-1 flex-col gap-2">
                <input
                  ref={fileInputRef}
                  id="profile-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={isPending}
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null
                    setPhotoError(null)
                    if (!file) {
                      setSelectedFile(null)
                      return
                    }
                    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
                      clearSelectedFile()
                      setPhotoError("Format foto harus JPEG, PNG, atau WebP.")
                      return
                    }
                    if (file.size > MAX_AVATAR_BYTES) {
                      clearSelectedFile()
                      setPhotoError("Ukuran foto maksimal 5 MB.")
                      return
                    }
                    setSelectedFile(file)
                  }}
                />
                <FieldDescription>
                  Format JPEG, PNG, atau WebP dengan ukuran maksimal 5 MB.
                </FieldDescription>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {selectedFile ? "Ganti pilihan" : "Pilih foto"}
                  </Button>
                  {selectedFile ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={clearSelectedFile}
                    >
                      Batalkan
                    </Button>
                  ) : null}
                  {user.avatarUrl && !selectedFile ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() => deleteMutation.mutate()}
                    >
                      {deleteMutation.isPending ? "Menghapus..." : "Hapus foto"}
                    </Button>
                  ) : null}
                </div>
                {selectedFile ? (
                  <p className="truncate text-xs text-muted-foreground">
                    Dipilih: {selectedFile.name}
                  </p>
                ) : null}
                {photoError ? <FieldError>{photoError}</FieldError> : null}
              </div>
            </div>
          </Field>

          <Field data-invalid={Boolean(fieldError)}>
            <FieldLabel htmlFor="profile-name">Nama</FieldLabel>
            <Input
              id="profile-name"
              name="name"
              autoComplete="name"
              value={name}
              disabled={isPending}
              aria-invalid={Boolean(fieldError)}
              onChange={(event) => {
                setName(event.target.value)
                setFieldError(null)
                setServerError(null)
              }}
            />
            {fieldError ? <FieldError>{fieldError}</FieldError> : null}
          </Field>

          {serverError ? <FieldError>{serverError}</FieldError> : null}

          <div className="flex justify-end">
            <Button type="submit" disabled={isPending}>
              {saveMutation.isPending ? "Menyimpan..." : "Simpan perubahan"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </FormSection>
  )
}

function SecuritySection() {
  const [values, setValues] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (data) => {
      setValues({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      })
      setErrors({})
      setServerError(null)
      toast.success(data.message)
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
    <FormSection
      title="Keamanan"
      description="Ganti password akun. Sesi di perangkat lain akan dikeluarkan, sesi ini tetap aktif."
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          setServerError(null)

          const result = changePasswordSchema.safeParse(values)
          if (!result.success) {
            setErrors(mapZodErrors(result.error))
            return
          }
          setErrors({})
          mutation.mutate({
            currentPassword: result.data.currentPassword,
            newPassword: result.data.newPassword,
          })
        }}
      >
        <FieldGroup>
          <Field data-invalid={Boolean(errors.currentPassword)}>
            <FieldLabel htmlFor="current-password">
              Password saat ini
            </FieldLabel>
            <PasswordInput
              id="current-password"
              autoComplete="current-password"
              value={values.currentPassword}
              aria-invalid={Boolean(errors.currentPassword)}
              onChange={(event) =>
                updateField("currentPassword", event.target.value)
              }
            />
            {errors.currentPassword ? (
              <FieldError>{errors.currentPassword}</FieldError>
            ) : null}
          </Field>
          <Field data-invalid={Boolean(errors.newPassword)}>
            <FieldLabel htmlFor="new-password">Password baru</FieldLabel>
            <PasswordInput
              id="new-password"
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
            <FieldLabel htmlFor="confirm-password">
              Konfirmasi password baru
            </FieldLabel>
            <PasswordInput
              id="confirm-password"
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
          <div className="flex justify-end">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Menyimpan..." : "Ganti password"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </FormSection>
  )
}

export function ProfileSettings({
  user,
  tutorContent,
}: {
  user: PublicUser
  tutorContent?: React.ReactNode
}) {
  return (
    <div className="flex flex-col">
      <ProfileSection user={user} />
      {tutorContent}
      <SecuritySection />
    </div>
  )
}
