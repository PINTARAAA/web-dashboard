import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  createSubject,
  updateSubject,
  type EducationLevel,
  type Subject,
} from "@/lib/master-data"
import { mapZodErrors } from "@/lib/schemas/auth"
import { subjectSchema, type SubjectValues } from "@/lib/schemas/master-data"

function toInitialValues(subject: Subject | null): SubjectValues {
  return {
    code: subject?.code ?? "",
    name: subject?.name ?? "",
    levelIds: subject?.levelIds ?? [],
    isActive: subject?.isActive ?? true,
  }
}

export function SubjectDialog({
  open,
  onOpenChange,
  subject,
  levels,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject?: Subject | null
  levels: EducationLevel[]
}) {
  const queryClient = useQueryClient()
  const isEdit = Boolean(subject)
  const [values, setValues] = useState<SubjectValues>(() =>
    toInitialValues(subject ?? null)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: {
      code: string
      name: string
      levelIds: string[]
      isActive: boolean
    }) =>
      subject
        ? updateSubject(subject.id, {
            name: input.name,
            levelIds: input.levelIds,
            isActive: input.isActive,
          })
        : createSubject(input),
    onSuccess: () => {
      toast.success(
        isEdit
          ? "Mata pelajaran berhasil diperbarui."
          : "Mata pelajaran berhasil dibuat."
      )
      void queryClient.invalidateQueries({ queryKey: ["subjects"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField<K extends keyof SubjectValues>(
    field: K,
    value: SubjectValues[K]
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

  function toggleLevel(levelId: string, checked: boolean) {
    const next = checked
      ? [...values.levelIds, levelId]
      : values.levelIds.filter((id) => id !== levelId)
    updateField("levelIds", next)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit mata pelajaran" : "Tambah mata pelajaran"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui informasi mata pelajaran."
              : "Buat mata pelajaran baru dan pilih jenjang yang tersedia."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)

            const result = subjectSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate({
              code: result.data.code.toUpperCase(),
              name: result.data.name,
              levelIds: result.data.levelIds,
              isActive: result.data.isActive,
            })
          }}
        >
          <div className="grid auto-rows-min gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(errors.code)}>
                <FieldLabel htmlFor="subject-code">Kode</FieldLabel>
                <Input
                  id="subject-code"
                  placeholder="MATEMATIKA"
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
                <FieldLabel htmlFor="subject-name">Nama</FieldLabel>
                <Input
                  id="subject-name"
                  placeholder="Matematika"
                  value={values.name}
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.name)}
                  onChange={(event) => updateField("name", event.target.value)}
                />
                {errors.name ? <FieldError>{errors.name}</FieldError> : null}
              </Field>
              <Field data-invalid={Boolean(errors.levelIds)}>
                <FieldLabel>Jenjang</FieldLabel>
                {levels.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada jenjang pendidikan.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {levels.map((level) => {
                      const id = `subject-level-${level.id}`
                      return (
                        <div key={level.id} className="flex items-center gap-2">
                          <Checkbox
                            id={id}
                            checked={values.levelIds.includes(level.id)}
                            disabled={mutation.isPending}
                            onCheckedChange={(checked) =>
                              toggleLevel(level.id, checked)
                            }
                          />
                          <label htmlFor={id} className="text-sm">
                            <span className="font-medium">{level.name}</span>{" "}
                            <span className="text-xs text-muted-foreground">
                              ({level.code})
                            </span>
                          </label>
                        </div>
                      )
                    })}
                  </div>
                )}
                {errors.levelIds ? (
                  <FieldError>{errors.levelIds}</FieldError>
                ) : null}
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
