import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { ParentCombobox } from "@/components/registrations/parent-combobox"
import { AvatarPicker } from "@/components/avatar-editor"
import { LevelChangeImpactDialog } from "@/components/students/level-change-impact-dialog"
import { StudentProfileFields } from "@/components/students/student-profile-fields"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import type { PublicUser, UserRole } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery } from "@/lib/master-data"
import { mapZodErrors } from "@/lib/schemas/auth"
import {
  studentProfileFieldsSchema,
  type StudentProfileFormValues,
} from "@/lib/schemas/students"
import {
  createStudent,
  deleteStudentAvatar,
  getLevelChangeImpact,
  studentQuery,
  updateStudent,
  uploadStudentAvatar,
  type CreateStudentPayload,
  type LevelChangeImpact,
  type StudentDetail,
  type UpdateStudentInput,
} from "@/lib/students"

function toFormValues(student?: StudentDetail): StudentProfileFormValues {
  return {
    name: student?.name ?? "",
    gender: student?.gender ?? "MALE",
    birthDate: student?.birthDate ?? "",
    schoolName: student?.schoolName ?? "",
    levelId: student?.levelId ?? "",
    gradeId: student?.gradeId ?? "",
    address: student?.address ?? "",
    latitude: student ? String(student.latitude) : "",
    longitude: student ? String(student.longitude) : "",
    identityNotes: student?.identityNotes ?? "",
  }
}

function buildUpdatePayload(
  values: StudentProfileFormValues
): UpdateStudentInput {
  return {
    name: values.name.trim(),
    gender: values.gender,
    birthDate: values.birthDate.trim(),
    schoolName: values.schoolName.trim(),
    gradeId: values.gradeId,
    address: values.address.trim(),
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    identityNotes: values.identityNotes.trim() || null,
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

export function StudentForm({
  mode,
  role,
  student,
}: {
  mode: "create" | "edit"
  role: UserRole
  student?: StudentDetail
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAdmin = role === "ADMIN"
  const isEdit = mode === "edit"

  const [values, setValues] = useState<StudentProfileFormValues>(() =>
    toFormValues(student)
  )
  const [parentId, setParentId] = useState("")
  const [selectedParent, setSelectedParent] = useState<PublicUser | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    student?.avatarUrl ?? null
  )
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const [pendingPayload, setPendingPayload] =
    useState<UpdateStudentInput | null>(null)
  const [impactDialog, setImpactDialog] = useState<{
    studentId: string
    gradeId: string
  } | null>(null)
  const [impact, setImpact] = useState<LevelChangeImpact | null>(null)
  const [impactLoading, setImpactLoading] = useState(false)
  const [impactError, setImpactError] = useState<string | null>(null)

  const levelsQuery = useQuery(educationLevelsQuery(true, true))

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

  function updateField(field: keyof StudentProfileFormValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }))
    clearErrors(field)
  }

  function handleLevelChange(levelId: string) {
    setValues((previous) => ({
      ...previous,
      levelId,
      gradeId: "",
    }))
    clearErrors("levelId", "gradeId")
  }

  const mutation = useMutation({
    mutationFn: async (payload: UpdateStudentInput) => {
      if (!student) {
        try {
          const input: CreateStudentPayload = {
            ...payload,
            name: payload.name!,
            gender: payload.gender!,
            birthDate: payload.birthDate!,
            schoolName: payload.schoolName!,
            gradeId: payload.gradeId!,
            address: payload.address!,
            latitude: payload.latitude!,
            longitude: payload.longitude!,
            ...(isAdmin ? { parentId } : {}),
          }
          const detail = await createStudent(input)
          return { ok: true as const, detail }
        } catch (error) {
          return { ok: false as const, area: "profile" as const, error }
        }
      }

      if (avatarFile) {
        try {
          const updated = await uploadStudentAvatar(student.id, avatarFile)
          setAvatarUrl(updated.avatarUrl ?? null)
          setAvatarFile(null)
          setAvatarRemoved(false)
          queryClient.setQueryData(studentQuery(student.id).queryKey, updated)
          void queryClient.invalidateQueries({ queryKey: ["students"] })
        } catch (error) {
          return { ok: false as const, area: "avatar" as const, error }
        }
      } else if (avatarRemoved && avatarUrl) {
        try {
          const updated = await deleteStudentAvatar(student.id)
          setAvatarUrl(updated.avatarUrl ?? null)
          setAvatarRemoved(false)
          queryClient.setQueryData(studentQuery(student.id).queryKey, updated)
          void queryClient.invalidateQueries({ queryKey: ["students"] })
        } catch (error) {
          return { ok: false as const, area: "avatar" as const, error }
        }
      }

      try {
        const detail = await updateStudent(student.id, payload)
        return { ok: true as const, detail }
      } catch (error) {
        return { ok: false as const, area: "profile" as const, error }
      }
    },
    onSuccess: (result) => {
      if (!result.ok) {
        const message = getErrorMessage(result.error)
        if (result.area === "avatar") {
          setAvatarError(message)
          if (impactDialog) {
            setImpactError(message)
          }
        } else if (impactDialog) {
          setImpactError(message)
        } else {
          setServerError(message)
        }
        return
      }

      const detail = result.detail
      void queryClient.invalidateQueries({ queryKey: ["students"] })
      void queryClient.invalidateQueries({ queryKey: ["registrations"] })
      queryClient.setQueryData(["students", detail.id], detail)
      if (!student) {
        toast.success("Data siswa berhasil dibuat.")
      } else if (impact?.levelChanged) {
        toast.success(
          `Jenjang diperbarui. ${impact.activeScheduleCount} jadwal dihentikan otomatis` +
            (impact.pendingOfferCount > 0
              ? `; ${impact.pendingOfferCount} tawaran pending dibatalkan`
              : "") +
            `. Plot ulang tutor untuk jenjang baru.`
        )
      } else {
        toast.success("Data siswa berhasil diperbarui.")
      }
      setImpactDialog(null)
      void navigate({
        to: "/dashboard/students/$studentId",
        params: { studentId: detail.id },
      })
    },
  })

  const newLevelId = useMemo(() => {
    if (!values.gradeId) return null
    for (const level of levelsQuery.data ?? []) {
      if ((level.grades ?? []).some((grade) => grade.id === values.gradeId)) {
        return level.id
      }
    }
    return null
  }, [levelsQuery.data, values.gradeId])

  async function requestLevelImpact(
    gradeId: string,
    payload: UpdateStudentInput
  ) {
    if (!student) return
    setImpactDialog({ studentId: student.id, gradeId })
    setImpact(null)
    setImpactError(null)
    setImpactLoading(true)
    setPendingPayload(payload)
    try {
      const data = await getLevelChangeImpact(student.id, gradeId)
      setImpact(data)
    } catch (error) {
      setImpactError(getErrorMessage(error))
    } finally {
      setImpactLoading(false)
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setAvatarError(null)
    setServerError(null)

    const parsed = studentProfileFieldsSchema.safeParse(values)
    const nextErrors = parsed.success ? {} : mapZodErrors(parsed.error)

    if (isAdmin && !isEdit && !parentId) {
      nextErrors.parentId = "Pilih wali murid."
    }

    if (isEdit && student && newLevelId && newLevelId !== student.levelId) {
      const hasVerified = student.registrations.some(
        (registration) => registration.status === "VERIFIED"
      )
      if (!isAdmin && hasVerified) {
        nextErrors.levelId =
          "Perubahan jenjang siswa yang sudah memiliki pendaftaran terverifikasi hanya dapat dilakukan Admin."
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    const data = parsed.success ? parsed.data : values

    if (!isEdit) {
      const payload = buildUpdatePayload(data)
      mutation.mutate(payload)
      return
    }

    const payload = buildUpdatePayload(data)
    const levelChanged = Boolean(
      student && newLevelId && newLevelId !== student.levelId
    )
    if (isAdmin && student && levelChanged) {
      void requestLevelImpact(values.gradeId, payload)
      return
    }
    mutation.mutate(payload)
  }

  function confirmLevelChange() {
    if (!pendingPayload) return
    setImpactError(null)
    mutation.mutate(pendingPayload)
  }

  const pending = mutation.isPending

  return (
    <form
      noValidate
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col"
      onSubmit={handleSubmit}
    >
      <div className="w-full flex-1">
        <div className="pb-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {isEdit ? "Edit Profil Siswa" : "Tambah Data Siswa"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isEdit
              ? "Perbarui biodata dan jenjang pendidikan siswa."
              : "Buat profil siswa terlebih dahulu, lalu daftarkan les kapan pun dibutuhkan."}
          </p>
        </div>

        {isAdmin && !isEdit ? (
          <FormSection
            title="Wali Murid"
            description="Pilih wali murid aktif yang akan terhubung dengan profil siswa."
          >
            <Field data-invalid={Boolean(errors.parentId)}>
              <FieldLabel htmlFor="student-parent">Wali murid</FieldLabel>
              <ParentCombobox
                id="student-parent"
                value={selectedParent}
                onValueChange={(parent) => {
                  setSelectedParent(parent)
                  setParentId(parent?.id ?? "")
                  clearErrors("parentId")
                }}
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
          </FormSection>
        ) : null}

        <FormSection
          title="Data Siswa"
          description="Biodata dasar, jenjang pendidikan, dan alamat tempat les siswa."
        >
          {isEdit && student ? (
            <Field className="mb-8">
              <FieldLabel htmlFor="student-avatar">Foto</FieldLabel>
              <AvatarPicker
                inputId="student-avatar"
                name={values.name || student.name}
                avatarUrl={avatarUrl}
                file={avatarFile}
                removeExisting={avatarRemoved}
                disabled={pending}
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
          ) : null}
          <StudentProfileFields
            values={values}
            errors={errors}
            disabled={pending}
            onFieldChange={updateField}
            onLevelChange={handleLevelChange}
            onCoordinatesChange={(latitude, longitude) => {
              setValues((previous) => ({
                ...previous,
                latitude,
                longitude,
              }))
              clearErrors("latitude", "longitude")
            }}
          />
        </FormSection>

        {serverError ? (
          <div className="mb-10 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {serverError}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 py-6">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            void navigate({
              to: isEdit
                ? "/dashboard/students/$studentId"
                : "/dashboard/students",
              params: isEdit ? { studentId: student?.id } : undefined,
            })
          }
        >
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Menyimpan..."
            : isEdit
              ? "Simpan perubahan"
              : "Tambah siswa"}
        </Button>
      </div>

      <LevelChangeImpactDialog
        open={Boolean(impactDialog)}
        studentName={student?.name ?? values.name}
        impact={impact}
        loading={impactLoading}
        error={impactError}
        pending={pending}
        onCancel={() => {
          setImpactDialog(null)
          setImpact(null)
          setPendingPayload(null)
        }}
        onConfirm={confirmLevelChange}
      />
    </form>
  )
}
