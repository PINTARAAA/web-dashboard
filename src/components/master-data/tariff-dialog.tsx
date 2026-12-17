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
import { CurrencyInput } from "@/components/ui/currency-input"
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
  createTariff,
  updateTariff,
  type EducationLevel,
  type EducationLevelTariff,
} from "@/lib/master-data"
import { mapZodErrors } from "@/lib/schemas/auth"
import { tariffSchema, type TariffValues } from "@/lib/schemas/master-data"

function toInitialValues(
  tariff: EducationLevelTariff | null
): TariffValues {
  return {
    pricePerSession: tariff ? String(tariff.pricePerSession) : "",
    tutorFee: tariff ? String(tariff.tutorFee) : "",
    sessionDurationMinutes: tariff
      ? String(tariff.sessionDurationMinutes)
      : "90",
    effectiveFrom: tariff?.effectiveFrom ?? "",
  }
}

export function TariffDialog({
  level,
  tariff,
  onOpenChange,
}: {
  level: EducationLevel
  tariff?: EducationLevelTariff | null
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const isEdit = Boolean(tariff)
  const [values, setValues] = useState<TariffValues>(() =>
    toInitialValues(tariff ?? null)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: {
      pricePerSession: number
      tutorFee: number
      sessionDurationMinutes?: number
      effectiveFrom: string
    }) =>
      tariff
        ? updateTariff(tariff.id, {
            pricePerSession: input.pricePerSession,
            tutorFee: input.tutorFee,
            sessionDurationMinutes: input.sessionDurationMinutes,
          })
        : createTariff(level.id, input),
    onSuccess: () => {
      toast.success(
        isEdit ? "Tarif berhasil diperbarui." : "Tarif berhasil ditambahkan."
      )
      void queryClient.invalidateQueries({
        queryKey: ["education-levels", level.id, "tariffs"],
      })
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
      onOpenChange(false)
    },
    onError: (error) => {
      setServerError(getErrorMessage(error))
    },
  })

  function updateField(field: keyof TariffValues, value: string) {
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

  const previewInstitutionFee =
    Number(values.pricePerSession || 0) - Number(values.tutorFee || 0)

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit tarif" : "Tambah tarif"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Perbarui tarif jenjang ${level.name}.`
              : `Buat tarif baru untuk jenjang ${level.name}.`}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            setServerError(null)

            const result = tariffSchema.safeParse(values)
            if (!result.success) {
              setErrors(mapZodErrors(result.error))
              return
            }

            setErrors({})
            mutation.mutate({
              pricePerSession: Number(result.data.pricePerSession),
              tutorFee: Number(result.data.tutorFee),
              sessionDurationMinutes:
                result.data.sessionDurationMinutes === ""
                  ? undefined
                  : Number(result.data.sessionDurationMinutes),
              effectiveFrom: result.data.effectiveFrom,
            })
          }}
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.pricePerSession)}>
              <FieldLabel htmlFor="tariff-price">Harga per sesi</FieldLabel>
              <CurrencyInput
                id="tariff-price"
                value={values.pricePerSession}
                disabled={mutation.isPending}
                aria-invalid={Boolean(errors.pricePerSession)}
                onValueChange={(value) =>
                  updateField("pricePerSession", value)
                }
              />
              {errors.pricePerSession ? (
                <FieldError>{errors.pricePerSession}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={Boolean(errors.tutorFee)}>
              <FieldLabel htmlFor="tariff-tutor-fee">Honor tutor</FieldLabel>
              <CurrencyInput
                id="tariff-tutor-fee"
                value={values.tutorFee}
                disabled={mutation.isPending}
                aria-invalid={Boolean(errors.tutorFee)}
                onValueChange={(value) => updateField("tutorFee", value)}
              />
              {errors.tutorFee ? (
                <FieldError>{errors.tutorFee}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={Boolean(errors.sessionDurationMinutes)}>
              <FieldLabel htmlFor="tariff-duration">
                Durasi sesi (menit)
              </FieldLabel>
              <Input
                id="tariff-duration"
                type="number"
                min={0}
                value={values.sessionDurationMinutes}
                disabled={mutation.isPending}
                aria-invalid={Boolean(errors.sessionDurationMinutes)}
                onChange={(event) =>
                  updateField("sessionDurationMinutes", event.target.value)
                }
              />
              {errors.sessionDurationMinutes ? (
                <FieldError>{errors.sessionDurationMinutes}</FieldError>
              ) : null}
            </Field>
            {!isEdit ? (
              <Field data-invalid={Boolean(errors.effectiveFrom)}>
                <FieldLabel htmlFor="tariff-effective-from">
                  Berlaku sejak
                </FieldLabel>
                <Input
                  id="tariff-effective-from"
                  type="date"
                  value={values.effectiveFrom}
                  disabled={mutation.isPending}
                  aria-invalid={Boolean(errors.effectiveFrom)}
                  onChange={(event) =>
                    updateField("effectiveFrom", event.target.value)
                  }
                />
                {errors.effectiveFrom ? (
                  <FieldError>{errors.effectiveFrom}</FieldError>
                ) : null}
              </Field>
            ) : null}
            <Field>
              <FieldLabel htmlFor="tariff-institution-fee">
                Bagian institusi
              </FieldLabel>
              <CurrencyInput
                id="tariff-institution-fee"
                readOnly
                value={String(
                  Number.isFinite(previewInstitutionFee)
                    ? previewInstitutionFee
                    : 0
                )}
              />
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
