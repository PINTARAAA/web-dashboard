import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getErrorMessage } from "@/lib/http"
import {
  createEducationLevel,
  updateEducationLevel,
  type EducationLevel,
} from "@/lib/master-data"
import {
  educationLevelSchema,
  type EducationLevelValues,
} from "@/lib/schemas/master-data"
import { mapZodErrors } from "@/lib/schemas/auth"

function toInitialValues(level: EducationLevel | null): EducationLevelValues {
  return {
    code: level?.code ?? "",
    name: level?.name ?? "",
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
  const isEdit = Boolean(level)
  const [values, setValues] = useState<EducationLevelValues>(() =>
    toInitialValues(level ?? null)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: { code: string; name: string; isActive: boolean }) =>
      level
        ? updateEducationLevel(level.id, {
            name: input.name,
            isActive: input.isActive,
          })
        : createEducationLevel(input),
    onSuccess: () => {
      toast.success(
        isEdit
          ? "Jenjang pendidikan berhasil diperbarui."
          : "Jenjang pendidikan berhasil dibuat."
      )
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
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

            const result = educationLevelSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate({
              code: result.data.code.toUpperCase(),
              name: result.data.name,
              isActive: result.data.isActive,
            })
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
