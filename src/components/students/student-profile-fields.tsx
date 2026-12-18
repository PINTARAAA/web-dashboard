import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { LocationInput } from "@/components/registrations/location-input"
import {
  Field,
  FieldDescription,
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
import { Textarea } from "@/components/ui/textarea"
import { educationLevelsQuery } from "@/lib/master-data"
import { studentGenderLabels } from "@/lib/registrations"
import type { StudentProfileFormValues } from "@/lib/schemas/students"
import type { StudentGender } from "@/lib/students"

const PLACEHOLDER_VALUE = "__placeholder__"

export function StudentProfileFields({
  values,
  errors,
  errorPrefix = "",
  disabled = false,
  onFieldChange,
  onLevelChange,
  onCoordinatesChange,
}: {
  values: StudentProfileFormValues
  errors: Record<string, string>
  errorPrefix?: string
  disabled?: boolean
  onFieldChange: (
    field: keyof StudentProfileFormValues,
    value: string
  ) => void
  onLevelChange: (levelId: string) => void
  onCoordinatesChange: (latitude: string, longitude: string) => void
}) {
  const levelsQuery = useQuery(educationLevelsQuery(true, true))
  const levels = useMemo(() => {
    return [...(levelsQuery.data ?? [])]
      .filter((level) => level.isActive || level.id === values.levelId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }, [levelsQuery.data, values.levelId])

  const selectedLevel = levels.find((level) => level.id === values.levelId)
  const grades = useMemo(() => {
    return [...(selectedLevel?.grades ?? [])]
      .filter((grade) => grade.isActive || grade.id === values.gradeId)
      .sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
      )
  }, [selectedLevel, values.gradeId])

  const error = (field: keyof StudentProfileFormValues) =>
    errors[`${errorPrefix}${field}`]

  return (
    <FieldGroup>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={Boolean(error("name"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-name`}>
            Nama siswa
          </FieldLabel>
          <Input
            id={`${errorPrefix}student-name`}
            placeholder="Contoh: Raka Pratama"
            value={values.name}
            disabled={disabled}
            aria-invalid={Boolean(error("name"))}
            onChange={(event) => onFieldChange("name", event.target.value)}
          />
          {error("name") ? <FieldError>{error("name")}</FieldError> : null}
        </Field>

        <Field data-invalid={Boolean(error("gender"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-gender`}>
            Jenis kelamin
          </FieldLabel>
          <Select
            items={studentGenderLabels}
            value={values.gender}
            disabled={disabled}
            onValueChange={(value) => {
              if (value) {
                onFieldChange("gender", String(value) as StudentGender)
              }
            }}
          >
            <SelectTrigger
              id={`${errorPrefix}student-gender`}
              className="w-full"
              aria-invalid={Boolean(error("gender"))}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {(Object.keys(studentGenderLabels) as StudentGender[]).map(
                  (gender) => (
                    <SelectItem key={gender} value={gender}>
                      {studentGenderLabels[gender]}
                    </SelectItem>
                  )
                )}
              </SelectGroup>
            </SelectContent>
          </Select>
          {error("gender") ? (
            <FieldError>{error("gender")}</FieldError>
          ) : null}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={Boolean(error("birthDate"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-birth-date`}>
            Tanggal lahir
          </FieldLabel>
          <Input
            id={`${errorPrefix}student-birth-date`}
            type="date"
            value={values.birthDate}
            disabled={disabled}
            aria-invalid={Boolean(error("birthDate"))}
            onChange={(event) =>
              onFieldChange("birthDate", event.target.value)
            }
          />
          {error("birthDate") ? (
            <FieldError>{error("birthDate")}</FieldError>
          ) : null}
        </Field>

        <Field data-invalid={Boolean(error("schoolName"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-school`}>
            Nama sekolah
          </FieldLabel>
          <Input
            id={`${errorPrefix}student-school`}
            placeholder="Contoh: SMPN 1 Surabaya"
            value={values.schoolName}
            disabled={disabled}
            aria-invalid={Boolean(error("schoolName"))}
            onChange={(event) =>
              onFieldChange("schoolName", event.target.value)
            }
          />
          {error("schoolName") ? (
            <FieldError>{error("schoolName")}</FieldError>
          ) : null}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={Boolean(error("levelId"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-level`}>
            Jenjang pendidikan
          </FieldLabel>
          <Select
            items={{
              [PLACEHOLDER_VALUE]: "Pilih jenjang",
              ...Object.fromEntries(
                levels.map((level) => [
                  level.id,
                  `${level.name} (${level.code})`,
                ])
              ),
            }}
            value={values.levelId || PLACEHOLDER_VALUE}
            disabled={disabled || levelsQuery.isLoading}
            onValueChange={(value) => {
              if (value && value !== PLACEHOLDER_VALUE) {
                onLevelChange(String(value))
              }
            }}
          >
            <SelectTrigger
              id={`${errorPrefix}student-level`}
              className="w-full"
              aria-invalid={Boolean(error("levelId"))}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={PLACEHOLDER_VALUE} disabled>
                  Pilih jenjang
                </SelectItem>
                {levels.map((level) => (
                  <SelectItem key={level.id} value={level.id}>
                    {level.name} ({level.code})
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {error("levelId") ? (
            <FieldError>{error("levelId")}</FieldError>
          ) : null}
        </Field>

        <Field data-invalid={Boolean(error("gradeId"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-grade`}>Kelas</FieldLabel>
          <Select
            items={{
              [PLACEHOLDER_VALUE]: "Pilih kelas",
              ...Object.fromEntries(
                grades.map((grade) => [grade.id, grade.name])
              ),
            }}
            value={values.gradeId || PLACEHOLDER_VALUE}
            disabled={
              disabled || !values.levelId || grades.length === 0
            }
            onValueChange={(value) => {
              if (value && value !== PLACEHOLDER_VALUE) {
                onFieldChange("gradeId", String(value))
              }
            }}
          >
            <SelectTrigger
              id={`${errorPrefix}student-grade`}
              className="w-full"
              aria-invalid={Boolean(error("gradeId"))}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={PLACEHOLDER_VALUE} disabled>
                  Pilih kelas
                </SelectItem>
                {grades.map((grade) => (
                  <SelectItem key={grade.id} value={grade.id}>
                    {grade.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {!values.levelId ? (
            <FieldDescription>
              Pilih jenjang pendidikan terlebih dahulu.
            </FieldDescription>
          ) : null}
          {error("gradeId") ? (
            <FieldError>{error("gradeId")}</FieldError>
          ) : null}
        </Field>
      </div>

      <Field data-invalid={Boolean(error("identityNotes"))}>
        <FieldLabel htmlFor={`${errorPrefix}student-identity-notes`}>
          Catatan identitas (opsional)
        </FieldLabel>
        <Textarea
          id={`${errorPrefix}student-identity-notes`}
          placeholder="Catatan tambahan terkait gaya belajar atau identitas siswa"
          value={values.identityNotes}
          disabled={disabled}
          aria-invalid={Boolean(error("identityNotes"))}
          onChange={(event) =>
            onFieldChange("identityNotes", event.target.value)
          }
        />
        {error("identityNotes") ? (
          <FieldError>{error("identityNotes")}</FieldError>
        ) : null}
      </Field>

      <div className="grid gap-5">
        <Field data-invalid={Boolean(error("address"))}>
          <FieldLabel htmlFor={`${errorPrefix}student-address`}>
            Alamat lengkap
          </FieldLabel>
          <Textarea
            id={`${errorPrefix}student-address`}
            placeholder="Jalan, nomor rumah, RT/RW, kelurahan, dan kecamatan"
            value={values.address}
            disabled={disabled}
            aria-invalid={Boolean(error("address"))}
            onChange={(event) => onFieldChange("address", event.target.value)}
          />
          {error("address") ? (
            <FieldError>{error("address")}</FieldError>
          ) : null}
        </Field>
        <LocationInput
          latitude={values.latitude}
          longitude={values.longitude}
          latitudeError={error("latitude")}
          longitudeError={error("longitude")}
          disabled={disabled}
          onChange={onCoordinatesChange}
        />
      </div>
    </FieldGroup>
  )
}
