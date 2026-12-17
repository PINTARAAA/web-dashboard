import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { LocationInput } from "@/components/registrations/location-input"
import { ParentCombobox } from "@/components/registrations/parent-combobox"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import type { PublicUser, UserRole } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery, subjectsQuery } from "@/lib/master-data"
import {
  createRegistration,
  dayOfWeekLabels,
  registrationQuery,
  resubmitRegistration,
  studentGenderLabels,
  updateRegistration,
  type CreateRegistrationInput,
  type RegistrationDetail,
  type StudentGender,
  type UpdateRegistrationInput,
} from "@/lib/registrations"
import { mapZodErrors } from "@/lib/schemas/auth"
import {
  registrationFormSchema,
  type RegistrationFormValues,
  type ScheduleSlotFormValues,
} from "@/lib/schemas/registrations"

const PLACEHOLDER_VALUE = "__placeholder__"

const sessionOptions = Array.from({ length: 7 }, (_, index) =>
  String(index + 1)
)

const dayItems = Object.fromEntries(
  Object.entries(dayOfWeekLabels).map(([value, label]) => [value, label])
)

function createDefaultValues(): RegistrationFormValues {
  return {
    parentId: "",
    student: {
      name: "",
      gender: "MALE",
      birthDate: "",
      schoolName: "",
      levelId: "",
      gradeId: "",
      address: "",
      latitude: "",
      longitude: "",
      identityNotes: "",
    },
    sessionsPerWeek: "2",
    subjects: [],
    scheduleSlots: [
      { dayOfWeek: "1", startTime: "15:00", endTime: "16:30" },
      { dayOfWeek: "3", startTime: "15:00", endTime: "16:30" },
    ],
  }
}

function toFormValues(
  registration: RegistrationDetail | undefined
): RegistrationFormValues {
  if (!registration) {
    return createDefaultValues()
  }

  return {
    parentId: registration.student.parentId,
    student: {
      name: registration.student.name,
      gender: registration.student.gender,
      birthDate: registration.student.birthDate,
      schoolName: registration.student.schoolName,
      levelId: registration.student.grade.levelId,
      gradeId: registration.student.gradeId,
      address: registration.student.address,
      latitude: String(registration.student.latitude),
      longitude: String(registration.student.longitude),
      identityNotes: registration.student.identityNotes ?? "",
    },
    sessionsPerWeek: String(registration.sessionsPerWeek),
    subjects: registration.subjects.map((subject) => subject.id),
    scheduleSlots: registration.scheduleSlots.map((slot) => ({
      dayOfWeek: String(slot.dayOfWeek),
      startTime: slot.startTime,
      endTime: slot.endTime,
    })),
  }
}

class ResubmitAfterSaveError extends Error {
  updated: RegistrationDetail

  constructor(error: unknown, updated: RegistrationDetail) {
    super(getErrorMessage(error))
    this.name = "ResubmitAfterSaveError"
    this.updated = updated
  }
}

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

export function RegistrationForm({
  mode,
  role,
  registration,
}: {
  mode: "create" | "edit"
  role: UserRole
  registration?: RegistrationDetail
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAdmin = role === "ADMIN"
  const isEdit = mode === "edit"

  const [values, setValues] = useState<RegistrationFormValues>(() =>
    toFormValues(registration)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [selectedParent, setSelectedParent] = useState<PublicUser | null>(null)

  const levelsQuery = useQuery(educationLevelsQuery(true))
  const levels = useMemo(() => {
    return [...(levelsQuery.data ?? [])]
      .filter((level) => level.isActive || level.id === values.student.levelId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }, [levelsQuery.data, values.student.levelId])

  const selectedLevel = levels.find(
    (level) => level.id === values.student.levelId
  )
  const grades = useMemo(() => {
    return [...(selectedLevel?.grades ?? [])]
      .filter((grade) => grade.isActive || grade.id === values.student.gradeId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
  }, [selectedLevel, values.student.gradeId])

  const subjectsQueryResult = useQuery({
    ...subjectsQuery({
      page: 1,
      limit: 100,
      levelId: values.student.levelId || undefined,
      sortBy: "name",
      sortOrder: "asc",
    }),
    enabled: Boolean(values.student.levelId),
  })
  const subjects = useMemo(() => {
    return (subjectsQueryResult.data?.data ?? []).filter(
      (subject) => subject.isActive || values.subjects.includes(subject.id)
    )
  }, [subjectsQueryResult.data, values.subjects])

  function clearErrors(...keys: string[]) {
    setErrors((previous) => {
      const next = { ...previous }
      let changed = false
      for (const key of Object.keys(next)) {
        if (
          keys.some((prefix) => key === prefix || key.startsWith(`${prefix}.`))
        ) {
          delete next[key]
          changed = true
        }
      }
      return changed ? next : previous
    })
    setServerError(null)
  }

  function updateParent(parent: PublicUser | null) {
    setSelectedParent(parent)
    setValues((previous) => ({ ...previous, parentId: parent?.id ?? "" }))
    clearErrors("parentId")
  }

  function updateStudent<K extends keyof RegistrationFormValues["student"]>(
    field: K,
    value: RegistrationFormValues["student"][K]
  ) {
    setValues((previous) => ({
      ...previous,
      student: { ...previous.student, [field]: value },
    }))
    clearErrors(`student.${String(field)}`)
  }

  function handleLevelChange(levelId: string) {
    if (levelId === PLACEHOLDER_VALUE) {
      return
    }
    setValues((previous) => ({
      ...previous,
      student: {
        ...previous.student,
        levelId,
        gradeId: "",
      },
      subjects: [],
    }))
    clearErrors("student.levelId", "student.gradeId", "subjects")
  }

  function toggleSubject(subjectId: string, checked: boolean) {
    setValues((previous) => ({
      ...previous,
      subjects: checked
        ? [...previous.subjects, subjectId]
        : previous.subjects.filter((id) => id !== subjectId),
    }))
    clearErrors("subjects")
  }

  function updateSessions(sessionsPerWeek: string) {
    setValues((previous) => ({ ...previous, sessionsPerWeek }))
    clearErrors("sessionsPerWeek", "scheduleSlots")
  }

  function updateSlot(index: number, updates: Partial<ScheduleSlotFormValues>) {
    setValues((previous) => ({
      ...previous,
      scheduleSlots: previous.scheduleSlots.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, ...updates } : slot
      ),
    }))
    clearErrors("scheduleSlots", `scheduleSlots.${index}`)
  }

  function addSlot() {
    setValues((previous) => {
      const nextDay = (previous.scheduleSlots.length % 7) + 1
      return {
        ...previous,
        scheduleSlots: [
          ...previous.scheduleSlots,
          {
            dayOfWeek: String(nextDay),
            startTime: "15:00",
            endTime: "16:30",
          },
        ],
      }
    })
    clearErrors("scheduleSlots")
  }

  function removeSlot(index: number) {
    setValues((previous) => ({
      ...previous,
      scheduleSlots: previous.scheduleSlots.filter(
        (_, slotIndex) => slotIndex !== index
      ),
    }))
    clearErrors("scheduleSlots")
  }

  function updateCoordinates(latitude: string, longitude: string) {
    setValues((previous) => ({
      ...previous,
      student: { ...previous.student, latitude, longitude },
    }))
    clearErrors("student.latitude", "student.longitude")
  }

  const mutation = useMutation({
    mutationFn: async ({
      payload,
      resubmit,
    }: {
      payload: CreateRegistrationInput | UpdateRegistrationInput
      resubmit: boolean
    }) => {
      if (!registration) {
        const detail = await createRegistration(
          payload as CreateRegistrationInput
        )
        return { detail, resubmitted: false }
      }

      const updated = await updateRegistration(
        registration.id,
        payload as UpdateRegistrationInput
      )

      if (!resubmit) {
        return { detail: updated, resubmitted: false }
      }

      try {
        const detail = await resubmitRegistration(updated.id)
        return { detail, resubmitted: true }
      } catch (error) {
        throw new ResubmitAfterSaveError(error, updated)
      }
    },
    onSuccess: ({ detail, resubmitted }) => {
      queryClient.setQueryData(registrationQuery(detail.id).queryKey, detail)
      void queryClient.invalidateQueries({ queryKey: ["registrations"] })

      if (!registration) {
        toast.success(
          isAdmin
            ? "Pendaftaran siswa berhasil dibuat dan langsung terverifikasi."
            : "Pendaftaran berhasil dikirim dan menunggu verifikasi."
        )
      } else if (resubmitted) {
        toast.success(
          "Perubahan disimpan dan pendaftaran berhasil diajukan ulang."
        )
      } else {
        toast.success("Perubahan pendaftaran berhasil disimpan.")
      }

      void navigate({
        to: "/dashboard/registrations/$registrationId",
        params: { registrationId: detail.id },
      })
    },
    onError: (error) => {
      if (error instanceof ResubmitAfterSaveError) {
        const updated = error.updated
        queryClient.setQueryData(
          registrationQuery(updated.id).queryKey,
          updated
        )
        void queryClient.invalidateQueries({ queryKey: ["registrations"] })
        setServerError(
          `${error.message}. Perubahan sudah tersimpan, tetapi pendaftaran masih berstatus ditolak. Silakan ajukan ulang dari halaman detail.`
        )
        return
      }
      setServerError(getErrorMessage(error))
    },
  })

  function submitForm(resubmit: boolean) {
    setServerError(null)
    const result = registrationFormSchema.safeParse(values)
    const nextErrors = result.success ? {} : mapZodErrors(result.error)

    if (isAdmin && !isEdit && !values.parentId) {
      nextErrors.parentId = "Pilih wali murid."
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})

    const parsed = result.success ? result.data : values
    const student = {
      name: parsed.student.name.trim(),
      gender: parsed.student.gender as StudentGender,
      birthDate: parsed.student.birthDate.trim(),
      schoolName: parsed.student.schoolName.trim(),
      gradeId: parsed.student.gradeId,
      address: parsed.student.address.trim(),
      latitude: Number(parsed.student.latitude),
      longitude: Number(parsed.student.longitude),
      identityNotes: parsed.student.identityNotes.trim() || null,
    }
    const payloadBase = {
      student,
      sessionsPerWeek: Number(parsed.sessionsPerWeek),
      subjects: parsed.subjects,
      scheduleSlots: parsed.scheduleSlots.map((slot) => ({
        dayOfWeek: Number(slot.dayOfWeek),
        startTime: slot.startTime,
        endTime: slot.endTime,
      })),
    }

    if (isAdmin && !isEdit) {
      mutation.mutate({
        payload: { ...payloadBase, parentId: values.parentId },
        resubmit: false,
      })
      return
    }

    mutation.mutate({ payload: payloadBase, resubmit })
  }

  const pending = mutation.isPending
  const isRejected = registration?.status === "REJECTED"
  const sessions = Number(values.sessionsPerWeek)
  const scheduleWarning =
    values.scheduleSlots.length < sessions
      ? `Minimal ${sessions} slot untuk frekuensi ${sessions} sesi per minggu.`
      : null
  return (
    <form
      noValidate
      className="flex flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        submitForm(false)
      }}
    >
      <div className="w-full flex-1">
        <div className="pb-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {isEdit ? "Edit Pendaftaran Siswa" : "Daftarkan Siswa"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Lengkapi profil siswa, lokasi tempat les, serta preferensi jadwal
            untuk mulai mencocokkan tutor terbaik.
          </p>
        </div>

        {!isEdit && isAdmin ? (
          <FormSection
            title="Wali Murid"
            description="Pendaftaran yang dibuat Admin langsung berstatus terverifikasi."
          >
            <FieldGroup>
              <Field data-invalid={Boolean(errors.parentId)}>
                <FieldLabel htmlFor="registration-parent">
                  Wali murid
                </FieldLabel>
                <ParentCombobox
                  id="registration-parent"
                  value={selectedParent}
                  onValueChange={updateParent}
                  onSearchInput={() => clearErrors("parentId")}
                  disabled={pending}
                  invalid={Boolean(errors.parentId)}
                />
                <FieldDescription>
                  Ketik minimal 2 karakter untuk mencari wali murid aktif.
                </FieldDescription>
                {errors.parentId ? (
                  <FieldError>{errors.parentId}</FieldError>
                ) : null}
              </Field>
            </FieldGroup>
          </FormSection>
        ) : null}

        <FormSection
          title="Data Siswa"
          description="Biodata dasar siswa yang akan didaftarkan pada program les privat Pintara."
        >
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors["student.name"])}>
                <FieldLabel htmlFor="student-name">Nama siswa</FieldLabel>
                <Input
                  id="student-name"
                  placeholder="Contoh: Raka Pratama"
                  value={values.student.name}
                  disabled={pending}
                  aria-invalid={Boolean(errors["student.name"])}
                  onChange={(event) =>
                    updateStudent("name", event.target.value)
                  }
                />
                {errors["student.name"] ? (
                  <FieldError>{errors["student.name"]}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={Boolean(errors["student.gender"])}>
                <FieldLabel htmlFor="student-gender">Jenis kelamin</FieldLabel>
                <Select
                  items={studentGenderLabels}
                  value={values.student.gender}
                  disabled={pending}
                  onValueChange={(value) => {
                    if (value) {
                      updateStudent("gender", String(value) as StudentGender)
                    }
                  }}
                >
                  <SelectTrigger
                    id="student-gender"
                    className="w-full"
                    aria-invalid={Boolean(errors["student.gender"])}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(
                        Object.keys(studentGenderLabels) as StudentGender[]
                      ).map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {studentGenderLabels[gender]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors["student.gender"] ? (
                  <FieldError>{errors["student.gender"]}</FieldError>
                ) : null}
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors["student.birthDate"])}>
                <FieldLabel htmlFor="student-birth-date">
                  Tanggal lahir
                </FieldLabel>
                <Input
                  id="student-birth-date"
                  type="date"
                  value={values.student.birthDate}
                  disabled={pending}
                  aria-invalid={Boolean(errors["student.birthDate"])}
                  onChange={(event) =>
                    updateStudent("birthDate", event.target.value)
                  }
                />
                {errors["student.birthDate"] ? (
                  <FieldError>{errors["student.birthDate"]}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={Boolean(errors["student.schoolName"])}>
                <FieldLabel htmlFor="student-school">Nama sekolah</FieldLabel>
                <Input
                  id="student-school"
                  placeholder="Contoh: SMPN 1 Surabaya"
                  value={values.student.schoolName}
                  disabled={pending}
                  aria-invalid={Boolean(errors["student.schoolName"])}
                  onChange={(event) =>
                    updateStudent("schoolName", event.target.value)
                  }
                />
                {errors["student.schoolName"] ? (
                  <FieldError>{errors["student.schoolName"]}</FieldError>
                ) : null}
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors["student.levelId"])}>
                <FieldLabel htmlFor="student-level">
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
                  value={values.student.levelId || PLACEHOLDER_VALUE}
                  disabled={pending || levelsQuery.isLoading}
                  onValueChange={(value) =>
                    handleLevelChange(String(value ?? ""))
                  }
                >
                  <SelectTrigger
                    id="student-level"
                    className="w-full"
                    aria-invalid={Boolean(errors["student.levelId"])}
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
                {errors["student.levelId"] ? (
                  <FieldError>{errors["student.levelId"]}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={Boolean(errors["student.gradeId"])}>
                <FieldLabel htmlFor="student-grade">Kelas</FieldLabel>
                <Select
                  items={{
                    [PLACEHOLDER_VALUE]: "Pilih kelas",
                    ...Object.fromEntries(
                      grades.map((grade) => [grade.id, grade.name])
                    ),
                  }}
                  value={values.student.gradeId || PLACEHOLDER_VALUE}
                  disabled={
                    pending || !values.student.levelId || grades.length === 0
                  }
                  onValueChange={(value) => {
                    if (value && value !== PLACEHOLDER_VALUE) {
                      updateStudent("gradeId", String(value))
                    }
                  }}
                >
                  <SelectTrigger
                    id="student-grade"
                    className="w-full"
                    aria-invalid={Boolean(errors["student.gradeId"])}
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
                {!values.student.levelId ? (
                  <FieldDescription>
                    Pilih jenjang pendidikan terlebih dahulu.
                  </FieldDescription>
                ) : null}
                {errors["student.gradeId"] ? (
                  <FieldError>{errors["student.gradeId"]}</FieldError>
                ) : null}
              </Field>
            </div>

            <Field data-invalid={Boolean(errors["student.identityNotes"])}>
              <FieldLabel htmlFor="student-identity-notes">
                Catatan identitas (opsional)
              </FieldLabel>
              <Textarea
                id="student-identity-notes"
                placeholder="Catatan tambahan terkait gaya belajar atau identitas siswa"
                value={values.student.identityNotes}
                disabled={pending}
                aria-invalid={Boolean(errors["student.identityNotes"])}
                onChange={(event) =>
                  updateStudent("identityNotes", event.target.value)
                }
              />
              {errors["student.identityNotes"] ? (
                <FieldError>{errors["student.identityNotes"]}</FieldError>
              ) : null}
            </Field>
          </FieldGroup>
        </FormSection>

        <FormSection
          title="Alamat & Titik Lokasi"
          description="Alamat tempat tinggal dan titik koordinat agar tutor dapat memperkirakan jarak tempuh."
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors["student.address"])}>
              <FieldLabel htmlFor="student-address">Alamat lengkap</FieldLabel>
              <Textarea
                id="student-address"
                placeholder="Jalan, nomor rumah, RT/RW, kelurahan, dan kecamatan"
                value={values.student.address}
                disabled={pending}
                aria-invalid={Boolean(errors["student.address"])}
                onChange={(event) =>
                  updateStudent("address", event.target.value)
                }
              />
              {errors["student.address"] ? (
                <FieldError>{errors["student.address"]}</FieldError>
              ) : null}
            </Field>
            <LocationInput
              latitude={values.student.latitude}
              longitude={values.student.longitude}
              latitudeError={errors["student.latitude"]}
              longitudeError={errors["student.longitude"]}
              disabled={pending}
              onChange={updateCoordinates}
            />
          </FieldGroup>
        </FormSection>

        <FormSection
          title="Kebutuhan Les"
          description="Pilih mata pelajaran, frekuensi pertemuan mingguan, dan preferensi jam belajar siswa."
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.subjects)}>
              <FieldLabel>Mata pelajaran</FieldLabel>
              {!values.student.levelId ? (
                <FieldDescription>
                  Pilih jenjang pendidikan terlebih dahulu untuk melihat mata
                  pelajaran yang tersedia.
                </FieldDescription>
              ) : subjectsQueryResult.isLoading ? (
                <FieldDescription>Memuat mata pelajaran...</FieldDescription>
              ) : subjects.length === 0 ? (
                <FieldDescription>
                  Tidak ada mata pelajaran yang tersedia untuk jenjang ini.
                </FieldDescription>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {subjects.map((subject) => {
                    const id = `registration-subject-${subject.id}`
                    return (
                      <div key={subject.id} className="flex items-center gap-2">
                        <Checkbox
                          id={id}
                          checked={values.subjects.includes(subject.id)}
                          disabled={pending}
                          onCheckedChange={(checked) =>
                            toggleSubject(subject.id, checked === true)
                          }
                        />
                        <FieldLabel htmlFor={id} className="font-normal">
                          {subject.name}
                        </FieldLabel>
                      </div>
                    )
                  })}
                </div>
              )}
              {subjectsQueryResult.isError ? (
                <FieldError>
                  {getErrorMessage(subjectsQueryResult.error)}
                </FieldError>
              ) : null}
              {errors.subjects ? (
                <FieldError>{errors.subjects}</FieldError>
              ) : null}
            </Field>

            <Field data-invalid={Boolean(errors.sessionsPerWeek)}>
              <FieldLabel htmlFor="registration-sessions">
                Frekuensi les per minggu
              </FieldLabel>
              <Select
                items={Object.fromEntries(
                  sessionOptions.map((value) => [value, `${value} sesi`])
                )}
                value={values.sessionsPerWeek}
                disabled={pending}
                onValueChange={(value) => {
                  if (value) {
                    updateSessions(String(value))
                  }
                }}
              >
                <SelectTrigger
                  id="registration-sessions"
                  className="w-full sm:w-48"
                  aria-invalid={Boolean(errors.sessionsPerWeek)}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {sessionOptions.map((value) => (
                      <SelectItem key={value} value={value}>
                        {value} sesi
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Total sesi per siswa per minggu. Jumlah slot jadwal minimal sama
                dengan frekuensi sesi.
              </FieldDescription>
              {errors.sessionsPerWeek ? (
                <FieldError>{errors.sessionsPerWeek}</FieldError>
              ) : null}
            </Field>

            <Field data-invalid={Boolean(errors.scheduleSlots)}>
              <FieldLabel>Preferensi jadwal</FieldLabel>
              <div className="mt-4">
                <div className="hidden gap-3 pb-2 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[1.2fr_1fr_1fr_36px]">
                  <span>Hari</span>
                  <span>Mulai</span>
                  <span>Selesai</span>
                  <span />
                </div>
                <div>
                  {values.scheduleSlots.map((slot, index) => (
                    <div
                      key={index}
                      className="grid gap-3 py-3 sm:grid-cols-[1.2fr_1fr_1fr_36px] sm:items-start"
                    >
                      <Field
                        className="gap-1.5"
                        data-invalid={Boolean(
                          errors[`scheduleSlots.${index}.dayOfWeek`]
                        )}
                      >
                        <FieldLabel
                          htmlFor={`schedule-slot-day-${index}`}
                          className="text-xs text-muted-foreground sm:sr-only"
                        >
                          Hari
                        </FieldLabel>
                        <Select
                          items={dayItems}
                          value={slot.dayOfWeek}
                          disabled={pending}
                          onValueChange={(value) => {
                            if (value) {
                              updateSlot(index, { dayOfWeek: String(value) })
                            }
                          }}
                        >
                          <SelectTrigger
                            id={`schedule-slot-day-${index}`}
                            className="w-full"
                            aria-invalid={Boolean(
                              errors[`scheduleSlots.${index}.dayOfWeek`]
                            )}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {Object.entries(dayOfWeekLabels).map(
                                ([value, label]) => (
                                  <SelectItem key={value} value={value}>
                                    {label}
                                  </SelectItem>
                                )
                              )}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        {errors[`scheduleSlots.${index}.dayOfWeek`] ? (
                          <FieldError>
                            {errors[`scheduleSlots.${index}.dayOfWeek`]}
                          </FieldError>
                        ) : null}
                      </Field>
                      <Field
                        className="gap-1.5"
                        data-invalid={Boolean(
                          errors[`scheduleSlots.${index}.startTime`]
                        )}
                      >
                        <FieldLabel
                          htmlFor={`schedule-slot-start-${index}`}
                          className="text-xs text-muted-foreground sm:sr-only"
                        >
                          Mulai
                        </FieldLabel>
                        <Input
                          id={`schedule-slot-start-${index}`}
                          type="time"
                          value={slot.startTime}
                          disabled={pending}
                          aria-invalid={Boolean(
                            errors[`scheduleSlots.${index}.startTime`]
                          )}
                          onChange={(event) =>
                            updateSlot(index, { startTime: event.target.value })
                          }
                        />
                        {errors[`scheduleSlots.${index}.startTime`] ? (
                          <FieldError>
                            {errors[`scheduleSlots.${index}.startTime`]}
                          </FieldError>
                        ) : null}
                      </Field>
                      <Field
                        className="gap-1.5"
                        data-invalid={Boolean(
                          errors[`scheduleSlots.${index}.endTime`]
                        )}
                      >
                        <FieldLabel
                          htmlFor={`schedule-slot-end-${index}`}
                          className="text-xs text-muted-foreground sm:sr-only"
                        >
                          Selesai
                        </FieldLabel>
                        <Input
                          id={`schedule-slot-end-${index}`}
                          type="time"
                          value={slot.endTime}
                          disabled={pending}
                          aria-invalid={Boolean(
                            errors[`scheduleSlots.${index}.endTime`]
                          )}
                          onChange={(event) =>
                            updateSlot(index, { endTime: event.target.value })
                          }
                        />
                        {errors[`scheduleSlots.${index}.endTime`] ? (
                          <FieldError>
                            {errors[`scheduleSlots.${index}.endTime`]}
                          </FieldError>
                        ) : null}
                      </Field>
                      <div className="flex justify-end sm:pt-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="mt-5 sm:mt-0"
                          disabled={pending || values.scheduleSlots.length <= 1}
                          aria-label={`Hapus slot jadwal ${index + 1}`}
                          onClick={() => removeSlot(index)}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={addSlot}
                >
                  <PlusIcon data-icon="inline-start" />
                  Tambah slot jadwal
                </Button>
                {scheduleWarning ? (
                  <span className="text-sm text-muted-foreground">
                    {scheduleWarning}
                  </span>
                ) : null}
              </div>
              {errors.scheduleSlots ? (
                <FieldError>{errors.scheduleSlots}</FieldError>
              ) : null}
            </Field>
          </FieldGroup>
        </FormSection>

        {serverError ? (
          <div className="mb-10 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {serverError}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 py-6">
        {isEdit && isRejected ? (
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => submitForm(true)}
          >
            {pending ? "Memproses..." : "Simpan & ajukan ulang"}
          </Button>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending
            ? "Menyimpan..."
            : isEdit
              ? "Simpan perubahan"
              : "Kirim pendaftaran"}
        </Button>
      </div>
    </form>
  )
}
