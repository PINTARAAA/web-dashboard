import { useEffect, useMemo, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ImagePlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiAssetUrl, getErrorMessage } from "@/lib/http"
import {
  createEducationLevel,
  deleteEducationLevelThumbnail,
  updateEducationLevel,
  uploadEducationLevelThumbnail,
  type EducationLevel,
} from "@/lib/master-data"
import {
  educationLevelSchema,
  type EducationLevelValues,
} from "@/lib/schemas/master-data"
import { mapZodErrors } from "@/lib/schemas/auth"

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024
const ALLOWED_THUMBNAIL_TYPES = ["image/jpeg", "image/png", "image/webp"]

function toInitialValues(level: EducationLevel | null): EducationLevelValues {
  return {
    code: level?.code ?? "",
    name: level?.name ?? "",
    description: level?.description ?? "",
    isActive: level?.isActive ?? true,
  }
}

export function EducationLevelDialog({
  open,
  onOpenChange,
  level,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  level?: EducationLevel | null
}) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isEdit = Boolean(level)
  const [values, setValues] = useState<EducationLevelValues>(() =>
    toInitialValues(level ?? null)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [thumbnailError, setThumbnailError] = useState<string | null>(null)
  const [removeThumbnail, setRemoveThumbnail] = useState(false)

  const previewUrl = useMemo(
    () => (thumbnailFile ? URL.createObjectURL(thumbnailFile) : null),
    [thumbnailFile]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const existingThumbnailUrl =
    level?.thumbnailUrl && !removeThumbnail
      ? apiAssetUrl(level.thumbnailUrl)
      : null
  const shownThumbnailUrl = previewUrl ?? existingThumbnailUrl

  function clearSelectedThumbnail() {
    setThumbnailFile(null)
    setThumbnailError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const mutation = useMutation({
    mutationFn: async (input: EducationLevelValues) => {
      const description = input.description || null
      const saved = level
        ? await updateEducationLevel(level.id, {
            name: input.name,
            description,
            isActive: input.isActive,
          })
        : await createEducationLevel({
            code: input.code.toUpperCase(),
            name: input.name,
            description,
            isActive: input.isActive,
          })

      if (thumbnailFile) {
        return uploadEducationLevelThumbnail(saved.id, thumbnailFile)
      }
      if (removeThumbnail && level?.thumbnailUrl) {
        return deleteEducationLevelThumbnail(saved.id)
      }
      return saved
    },
    onSuccess: () => {
      toast.success(
        isEdit
          ? "Jenjang pendidikan berhasil diperbarui."
          : "Jenjang pendidikan berhasil dibuat."
      )
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
      void queryClient.invalidateQueries({ queryKey: ["public", "landing"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField<K extends keyof EducationLevelValues>(
    field: K,
    value: EducationLevelValues[K]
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit jenjang pendidikan" : "Tambah jenjang pendidikan"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui informasi jenjang pendidikan."
              : "Buat jenjang pendidikan baru seperti SD, SMP, atau SMA."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)

            if (thumbnailError) {
              return
            }

            const result = educationLevelSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate(result.data)
          }}
        >
          <div className="grid auto-rows-min gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(errors.code)}>
                <FieldLabel htmlFor="level-code">Kode</FieldLabel>
                <Input
                  id="level-code"
                  placeholder="SD"
                  value={values.code}
                  disabled={isEdit || mutation.isPending}
                  aria-invalid={Boolean(errors.code)}
                  onChange={(event) =>
                    updateField("code", event.target.value.toUpperCase())
                  }
                />
                {errors.code ? <FieldError>{errors.code}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="level-name">Nama</FieldLabel>
                <Input
                  id="level-name"
                  placeholder="Sekolah Dasar"
                  value={values.name}
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.name)}
                  onChange={(event) => updateField("name", event.target.value)}
                />
                {errors.name ? <FieldError>{errors.name}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.description)}>
                <FieldLabel htmlFor="level-description">Deskripsi</FieldLabel>
                <Textarea
                  id="level-description"
                  placeholder="Deskripsi singkat jenjang yang tampil di halaman layanan."
                  rows={3}
                  value={values.description}
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.description)}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                />
                {errors.description ? (
                  <FieldError>{errors.description}</FieldError>
                ) : null}
              </Field>
              <Field data-invalid={Boolean(thumbnailError)}>
                <FieldLabel htmlFor="level-thumbnail">Thumbnail</FieldLabel>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex h-28 w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40 sm:w-44">
                    {shownThumbnailUrl ? (
                      <img
                        src={shownThumbnailUrl}
                        alt="Preview thumbnail jenjang"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlusIcon className="size-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <input
                      ref={fileInputRef}
                      id="level-thumbnail"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={mutation.isPending}
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null
                        setThumbnailError(null)
                        if (!file) {
                          setThumbnailFile(null)
                          return
                        }
                        if (!ALLOWED_THUMBNAIL_TYPES.includes(file.type)) {
                          setThumbnailError(
                            "Format thumbnail harus JPEG, PNG, atau WebP."
                          )
                          event.target.value = ""
                          return
                        }
                        if (file.size > MAX_THUMBNAIL_BYTES) {
                          setThumbnailError(
                            "Ukuran thumbnail maksimal 5MB."
                          )
                          event.target.value = ""
                          return
                        }
                        setThumbnailFile(file)
                        setRemoveThumbnail(false)
                      }}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        type="button"
                        disabled={mutation.isPending}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <ImagePlusIcon data-icon="inline-start" />
                        Pilih gambar
                      </Button>
                      {shownThumbnailUrl ? (
                        <Button
                          variant="outline"
                          type="button"
                          disabled={mutation.isPending}
                          onClick={() => {
                            clearSelectedThumbnail()
                            setRemoveThumbnail(true)
                          }}
                        >
                          <Trash2Icon data-icon="inline-start" />
                          Hapus
                        </Button>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      JPEG, PNG, atau WebP. Maksimal 5MB. Jika tidak ada
                      thumbnail, kartu layanan menampilkan siluet jenjang.
                    </p>
                    {thumbnailError ? (
                      <FieldError>{thumbnailError}</FieldError>
                    ) : null}
                  </div>
                </div>
              </Field>
              <Field>
                <div className="flex items-center gap-2">
                  <Switch
                    id="is-active"
                    checked={values.isActive}
                    disabled={mutation.isPending}
                    onCheckedChange={(checked) =>
                      updateField("isActive", checked)
                    }
                  />
                  <label htmlFor="is-active" className="text-sm">
                    Aktif
                  </label>
                </div>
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
              {mutation.isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
