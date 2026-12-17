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
  createGrade,
  updateGrade,
  type EducationLevel,
  type Grade,
} from "@/lib/master-data"
import { mapZodErrors } from "@/lib/schemas/auth"
import { gradeSchema, type GradeValues } from "@/lib/schemas/master-data"

export function GradeDialog({
  level,
  grade,
  onOpenChange,
}: {
  level: EducationLevel
  grade?: Grade | null
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const isEdit = Boolean(grade)
  const [values, setValues] = useState<GradeValues>({
    name: grade?.name ?? "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: { name: string }) =>
      grade ? updateGrade(grade.id, input) : createGrade(level.id, input),
    onSuccess: () => {
      toast.success(
        isEdit ? "Kelas berhasil diperbarui." : "Kelas berhasil ditambahkan."
      )
      void queryClient.invalidateQueries({
        queryKey: ["education-levels", level.id, "grades"],
      })
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField(field: keyof GradeValues, value: string) {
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
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit kelas" : "Tambah kelas"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Perbarui informasi kelas untuk jenjang ${level.name}.`
              : `Buat kelas baru untuk jenjang ${level.name}.`}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)

            const result = gradeSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate({ name: result.data.name })
          }}
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor="grade-name">Nama kelas</FieldLabel>
              <Input
                id="grade-name"
                placeholder="Kelas 1"
                value={values.name}
                disabled={mutation.isPending}
                aria-invalid={Boolean(errors.name)}
                onChange={(event) => updateField("name", event.target.value)}
              />
              {errors.name ? <FieldError>{errors.name}</FieldError> : null}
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
              {mutation.isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
