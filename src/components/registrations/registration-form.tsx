import { IdentityCell } from "@/components/identity-cell"
import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { InfoIcon } from "lucide-react"
import { toast } from "sonner"

import { ParentCombobox } from "@/components/registrations/parent-combobox"
import { ScheduleSlotEditor } from "@/components/registrations/schedule-slot-editor"
import { StudentProfileFields } from "@/components/students/student-profile-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { PublicUser, UserRole } from "@/lib/api"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery, subjectsQuery } from "@/lib/master-data"
import {
  createRegistration,
  registrationQuery,
  resubmitRegistration,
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
import type { StudentProfileFormValues } from "@/lib/schemas/students"
import { studentQuery, studentsQuery } from "@/lib/students"

const PLACEHOLDER_VALUE = "__placeholder__"

function createDefaultValues(
  initialStudentId?: string,
  initialMode?: "EXISTING" | "NEW"
): RegistrationFormValues {
  return {
    parentId: "",
    studentMode: initialMode ?? (initialStudentId ? "EXISTING" : "NEW"),
    studentId: initialStudentId ?? "",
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
    scheduleSlots: [{ dayOfWeek: "1", startTime: "15:00", subjectIds: [] }],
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
    studentMode: "NEW",
    studentId: registration.student.id,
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
    scheduleSlots: registration.scheduleSlots.map((slot) => ({
      dayOfWeek: String(slot.dayOfWeek),
      startTime: slot.startTime,
      subjectIds: slot.subjects.map((subject) => subject.id),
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
  initialStudentId,
  initialMode,
}: {
  mode: "create" | "edit"
  role: UserRole
  registration?: RegistrationDetail
  initialStudentId?: string
  initialMode?: "EXISTING" | "NEW"
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAdmin = role === "ADMIN"
  const isEdit = mode === "edit"

  const [values, setValues] = useState<RegistrationFormValues>(() =>
    registration
      ? toFormValues(registration)
      : createDefaultValues(initialStudentId, initialMode)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [selectedParent, setSelectedParent] = useState<PublicUser | null>(null)

  const prefillStudentQuery = useQuery({
    ...studentQuery(initialStudentId ?? ""),
    enabled: Boolean(initialStudentId) && !isEdit,
  })

  const prefilledStudent = prefillStudentQuery.data
  const effectiveParentId =
    values.parentId ||
    (prefilledStudent && prefilledStudent.id === values.studentId
      ? prefilledStudent.parentId
      : "")
  const effectiveSelectedParent: PublicUser | null =
    selectedParent ??
    (isAdmin && prefilledStudent && prefilledStudent.id === values.studentId
      ? {
          id: prefilledStudent.parent.id,
          name: prefilledStudent.parent.name,
          email: prefilledStudent.parent.email,
          phone: prefilledStudent.parent.phone,
          role: "PARENT",
          status: "ACTIVE",
          avatarUrl: null,
          createdAt: prefilledStudent.createdAt,
          updatedAt: prefilledStudent.updatedAt,
        }
      : null)

  const studentsListQuery = useQuery({
    ...studentsQuery({
      page: 1,
      limit: 100,
      parentId: isAdmin ? effectiveParentId || undefined : undefined,
      sortBy: "name",
      sortOrder: "asc",
    }),
    enabled:
      !isEdit &&
      values.studentMode === "EXISTING" &&
      (!isAdmin || Boolean(effectiveParentId)),
  })

  const selectedStudent = useMemo(() => {
    if (!values.studentId) return null
    const fromList = (studentsListQuery.data?.data ?? []).find(
      (student) => student.id === values.studentId
    )
    if (fromList) return fromList
    const prefilled = prefillStudentQuery.data
    if (prefilled && prefilled.id === values.studentId) return prefilled
    return null
  }, [
    studentsListQuery.data,
    prefillStudentQuery.data,
    values.studentId,
  ])

  const isExistingMode = !isEdit && values.studentMode === "EXISTING"
  const effectiveLevelId = isExistingMode
    ? selectedStudent?.levelId ?? ""
    : values.student.levelId

  const levelsQuery = useQuery(educationLevelsQuery(true, true))
  const levels = useMemo(() => {
    return [...(levelsQuery.data ?? [])]
      .filter((level) => level.isActive || level.id === effectiveLevelId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }, [levelsQuery.data, effectiveLevelId])

  const selectedLevel = levels.find((level) => level.id === effectiveLevelId)
  const activeTariff = selectedLevel?.activeTariff ?? null
  const durationMinutes = activeTariff?.sessionDurationMinutes ?? null

  const subjectsQueryResult = useQuery({
    ...subjectsQuery({
      page: 1,
      limit: 100,
      levelId: effectiveLevelId || undefined,
      sortBy: "name",
      sortOrder: "asc",
    }),
    enabled: Boolean(effectiveLevelId),
  })
  const selectedSubjectIds = useMemo(
    () => values.scheduleSlots.flatMap((slot) => slot.subjectIds),
    [values.scheduleSlots]
  )
  const subjects = useMemo(() => {
    return (subjectsQueryResult.data?.data ?? []).filter(
      (subject) => subject.isActive || selectedSubjectIds.includes(subject.id)
    )
  }, [subjectsQueryResult.data, selectedSubjectIds])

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
    setValues((previous) => ({
      ...previous,
      parentId: parent?.id ?? "",
      studentId:
        previous.studentId &&
        selectedStudent &&
        selectedStudent.parentId === parent?.id
          ? previous.studentId
          : "",
    }))
    clearErrors("parentId", "studentId")
  }

  function handleModeChange(nextMode: "EXISTING" | "NEW") {
    setValues((previous) => ({
      ...previous,
      studentMode: nextMode,
      studentId: nextMode === "EXISTING" ? previous.studentId : "",
      scheduleSlots: previous.scheduleSlots.map((slot) => ({
        ...slot,
        subjectIds: [],
      })),
    }))
    clearErrors("student", "studentId", "scheduleSlots")
  }

  function handleStudentSelect(studentId: string) {
    setValues((previous) => ({
      ...previous,
      studentMode: "EXISTING",
      studentId,
      scheduleSlots: previous.scheduleSlots.map((slot) => ({
        ...slot,
        subjectIds: [],
      })),
    }))
    clearErrors("studentId", "scheduleSlots")
  }

  function updateStudent<K extends keyof StudentProfileFormValues>(
    field: K,
    value: StudentProfileFormValues[K]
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
      scheduleSlots: previous.scheduleSlots.map((slot) => ({
        ...slot,
        subjectIds: [],
      })),
    }))
    clearErrors("student.levelId", "student.gradeId", "scheduleSlots")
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

  function addSlot(slot: ScheduleSlotFormValues) {
    setValues((previous) => {
      if (previous.scheduleSlots.length >= 7) {
        return previous
      }
      return {
        ...previous,
        scheduleSlots: [...previous.scheduleSlots, slot],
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
      void queryClient.invalidateQueries({ queryKey: ["students"] })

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

    if (isAdmin && !isEdit && !effectiveParentId) {
      nextErrors.parentId = "Pilih wali murid."
    }

    if (!isEdit && values.studentMode === "EXISTING" && !selectedStudent) {
      nextErrors.studentId = "Pilih siswa terdaftar."
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})

    const parsed = result.success ? result.data : values
    const scheduleSlots = parsed.scheduleSlots.map((slot) => ({
      dayOfWeek: Number(slot.dayOfWeek),
      startTime: slot.startTime,
      subjectIds: slot.subjectIds,
    }))

    if (isEdit) {
      mutation.mutate({ payload: { scheduleSlots }, resubmit })
      return
    }

    if (values.studentMode === "EXISTING") {
      const payload: CreateRegistrationInput = {
        ...(isAdmin ? { parentId: effectiveParentId } : {}),
        studentId: parsed.studentId,
        scheduleSlots,
      }
      mutation.mutate({ payload, resubmit: false })
      return
    }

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
    mutation.mutate({
      payload: {
        ...(isAdmin ? { parentId: effectiveParentId } : {}),
        student,
        scheduleSlots,
      },
      resubmit: false,
    })
  }

  const pending = mutation.isPending
  const isRejected = registration?.status === "REJECTED"

  const studentSelectItems = useMemo(() => {
    const items: Record<string, string> = {
      [PLACEHOLDER_VALUE]: "Pilih anak terdaftar",
    }
    for (const student of studentsListQuery.data?.data ?? []) {
      items[student.id] = `${student.name} - ${student.gradeName}`
    }
    if (selectedStudent && !items[selectedStudent.id]) {
      items[selectedStudent.id] = `${selectedStudent.name} - ${selectedStudent.gradeName}`
    }
    return items
  }, [studentsListQuery.data, selectedStudent])

  return (
    <form
      noValidate
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col"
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
            {isEdit
              ? "Perbarui jadwal les rutin siswa. Perubahan biodata dilakukan melalui menu Data Siswa."
              : "Pilih anak terdaftar atau buat profil siswa baru, lalu tentukan jadwal les rutin."}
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
                  value={effectiveSelectedParent}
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

        {!isEdit ? (
          <FormSection
            title="Mode Pendaftaran"
            description="Gunakan profil siswa yang sudah ada atau buat profil siswa baru sekaligus mendaftarkan les."
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="registration-mode">
                  Pilih mode
                </FieldLabel>
                <Select
                  items={{
                    EXISTING: "Anak Terdaftar",
                    NEW: "Anak Baru",
                  }}
                  value={values.studentMode}
                  disabled={pending}
                  onValueChange={(value) => {
                    if (value === "EXISTING" || value === "NEW") {
                      handleModeChange(value)
                    }
                  }}
                >
                  <SelectTrigger id="registration-mode" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="EXISTING">Anak Terdaftar</SelectItem>
                      <SelectItem value="NEW">Anak Baru</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldDescription>
                  {values.studentMode === "EXISTING"
                    ? "Pilih anak yang profilnya sudah tersimpan di Data Siswa."
                    : "Lengkapi biodata siswa baru; profil dan pendaftaran dibuat bersamaan."}
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FormSection>
        ) : null}

        {!isEdit && values.studentMode === "EXISTING" ? (
          <FormSection
            title="Anak Terdaftar"
            description="Pilih profil siswa yang sudah ada. Tidak ada profil siswa baru yang dibuat."
          >
            <FieldGroup>
              {isAdmin && !values.parentId ? (
                <FieldDescription>
                  Pilih wali murid terlebih dahulu untuk melihat daftar anak.
                </FieldDescription>
              ) : (
                <>
                  <Field data-invalid={Boolean(errors.studentId)}>
                    <FieldLabel htmlFor="registration-student">
                      Siswa
                    </FieldLabel>
                    <Select
                      items={studentSelectItems}
                      value={values.studentId || PLACEHOLDER_VALUE}
                      disabled={pending || studentsListQuery.isLoading}
                      onValueChange={(value) => {
                        if (value && value !== PLACEHOLDER_VALUE) {
                          handleStudentSelect(String(value))
                        }
                      }}
                    >
                      <SelectTrigger
                        id="registration-student"
                        className="w-full"
                        aria-invalid={Boolean(errors.studentId)}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value={PLACEHOLDER_VALUE} disabled>
                            Pilih anak terdaftar
                          </SelectItem>
                          {studentsListQuery.data?.data.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.name} - {student.gradeName}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {studentsListQuery.isLoading ? (
                      <FieldDescription>Memuat data anak...</FieldDescription>
                    ) : null}
                    {studentsListQuery.isError ? (
                      <FieldError>
                        {getErrorMessage(studentsListQuery.error)}
                      </FieldError>
                    ) : null}
                    {!studentsListQuery.isLoading &&
                    !studentsListQuery.isError &&
                    (studentsListQuery.data?.data.length ?? 0) === 0 ? (
                      <FieldDescription>
                        Belum ada anak terdaftar untuk wali ini. Gunakan mode
                        Anak Baru untuk membuat profil terlebih dahulu.
                      </FieldDescription>
                    ) : null}
                    {errors.studentId ? (
                      <FieldError>{errors.studentId}</FieldError>
                    ) : null}
                  </Field>

                  {selectedStudent ? (
                    <div className="rounded-md border bg-muted/30 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{selectedStudent.name}</p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {selectedStudent.levelName} (
                            {selectedStudent.levelCode}) ·{" "}
                            {selectedStudent.gradeName}
                          </p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {selectedStudent.schoolName}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          render={
                            <Link
                              to="/dashboard/students/$studentId/edit"
                              params={{ studentId: selectedStudent.id }}
                            />
                          }
                        >
                          Edit profil anak
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </FieldGroup>
          </FormSection>
        ) : null}

        {isEdit && registration ? (
          <FormSection
            title="Data Siswa"
            description="Profil siswa dikelola melalui menu Data Siswa. Biodata tidak dapat diubah dari form pendaftaran."
          >
            <div className="rounded-md border bg-muted/30 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <IdentityCell
                    name={registration.student.name}
                    avatarUrl={registration.student.avatarUrl}
                    nameClassName="font-medium"
                  />
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {registration.student.grade.levelName} (
                    {registration.student.grade.levelCode}) ·{" "}
                    {registration.student.grade.name}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {registration.student.schoolName}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  render={
                    <Link
                      to="/dashboard/students/$studentId/edit"
                      params={{ studentId: registration.student.id }}
                    />
                  }
                >
                  Edit profil anak
                </Button>
              </div>
            </div>
          </FormSection>
        ) : null}

        {!isEdit && values.studentMode === "NEW" ? (
          <FormSection
            title="Data Siswa"
            description="Biodata dasar, jenjang pendidikan, dan alamat siswa yang akan dibuat serta didaftarkan."
          >
            <StudentProfileFields
              values={values.student}
              errors={errors}
              errorPrefix="student."
              disabled={pending}
              onFieldChange={updateStudent}
              onLevelChange={handleLevelChange}
              onCoordinatesChange={updateCoordinates}
            />
          </FormSection>
        ) : null}

        <FormSection
          title="Slot Jadwal Mingguan"
          description="Setiap slot berisi hari, jam mulai, dan mapel yang ditempuh. Jam selesai dihitung otomatis oleh sistem sesuai durasi jenjang siswa."
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.scheduleSlots)}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel>Slot jadwal rutin</FieldLabel>
                {durationMinutes && selectedLevel ? (
                  <Badge variant="secondary">
                    Durasi {durationMinutes} menit/sesi
                  </Badge>
                ) : null}
              </div>
              {!effectiveLevelId ? (
                <FieldDescription>
                  {isExistingMode
                    ? "Pilih anak terdaftar terlebih dahulu untuk melihat mata pelajaran yang tersedia."
                    : "Pilih jenjang pendidikan terlebih dahulu untuk melihat mata pelajaran yang tersedia."}
                </FieldDescription>
              ) : subjectsQueryResult.isLoading ? (
                <FieldDescription>Memuat mata pelajaran...</FieldDescription>
              ) : null}
              {subjectsQueryResult.isError ? (
                <FieldError>
                  {getErrorMessage(subjectsQueryResult.error)}
                </FieldError>
              ) : null}
              <ScheduleSlotEditor
                slots={values.scheduleSlots}
                subjects={subjects}
                durationMinutes={durationMinutes}
                errors={errors}
                disabled={pending}
                canAdd={
                  Boolean(effectiveLevelId) &&
                  !subjectsQueryResult.isLoading &&
                  !subjectsQueryResult.isError &&
                  subjects.length > 0
                }
                onAddSlot={addSlot}
                onUpdateSlot={updateSlot}
                onRemoveSlot={removeSlot}
              />
              {errors.scheduleSlots ? (
                <FieldError>{errors.scheduleSlots}</FieldError>
              ) : null}
            </Field>
          </FieldGroup>
        </FormSection>

        <FormSection
          title="Rincian Biaya"
          description="Estimasi biaya berdasarkan tarif aktif jenjang dan jumlah slot jadwal mingguan."
        >
          {!selectedLevel ? (
            <p className="text-sm text-muted-foreground">
              Pilih jenjang pendidikan terlebih dahulu untuk melihat rincian
              biaya.
            </p>
          ) : !activeTariff ? (
            <p className="text-sm text-muted-foreground">
              Tarif untuk jenjang ini belum tersedia.
            </p>
          ) : (
            <>
              <div className="space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    Tarif per sesi
                    {durationMinutes ? ` (${durationMinutes} menit)` : ""}
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(activeTariff.pricePerSession)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Jumlah sesi</span>
                  <span className="font-mono font-medium tabular-nums">
                    {values.scheduleSlots.length} sesi/minggu
                  </span>
                </div>
              </div>

              <div className="my-3.5 border-t" />

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Estimasi per bulan</p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                    (4 minggu &middot;{" "}
                    {formatRupiah(
                      activeTariff.pricePerSession * values.scheduleSlots.length
                    )}
                    /minggu)
                  </p>
                </div>
                <p className="font-mono text-xl font-semibold tracking-tight whitespace-nowrap tabular-nums">
                  {formatRupiah(
                    activeTariff.pricePerSession *
                      values.scheduleSlots.length *
                      4
                  )}
                </p>
              </div>

              <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <InfoIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
                <p>
                  Estimasi biaya dapat berubah mengikuti tarif aktif jenjang.
                  Biaya final mengacu pada tarif saat sesi tercatat.
                </p>
              </div>
            </>
          )}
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
