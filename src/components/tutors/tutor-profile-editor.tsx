import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ExternalLinkIcon } from "lucide-react"
import { toast } from "sonner"

import { ProfileAvatarEditor } from "@/components/avatar-editor"
import { LocationInput } from "@/components/registrations/location-input"
import {
  TutorAvailabilityEditor,
  type TutorAvailabilityFormSlot,
} from "@/components/tutors/tutor-availability-editor"
import { TutorSubjectSelector } from "@/components/tutors/tutor-subject-selector"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/http"
import { mapZodErrors } from "@/lib/schemas/auth"
import {
  tutorAvailabilityFormSchema,
  tutorProfileFormSchema,
  type TutorProfileFormValues,
} from "@/lib/schemas/tutors"
import {
  replaceMyTutorAvailability,
  replaceMyTutorSubjects,
  replaceTutorAvailability,
  replaceTutorSubjects,
  updateMyTutorProfile,
  updateTutorProfile,
  type TutorProfileDetail,
  type TutorSubjectInput,
} from "@/lib/tutors"
import { deleteUserAvatar, uploadUserAvatar } from "@/lib/users"

function ServerError({ message }: { message: string | null }) {
  if (!message) {
    return null
  }

  return (
    <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
      {message}
    </div>
  )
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

function getWhatsAppUrl(phone: string) {
  const digits = phone.replace(/\D/g, "")
  if (!digits) {
    return null
  }
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`
}

export function TutorProfileEditor({
  tutor,
  isSelf = false,
}: {
  tutor: TutorProfileDetail
  isSelf?: boolean
}) {
  const queryClient = useQueryClient()

  const [profileValues, setProfileValues] = useState<TutorProfileFormValues>(
    () => ({
      bio: tutor.bio ?? "",
      lastEducation: tutor.lastEducation ?? "",
      address: tutor.address ?? "",
      latitude: tutor.latitude === null ? "" : String(tutor.latitude),
      longitude: tutor.longitude === null ? "" : String(tutor.longitude),
    })
  )
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})
  const [profileServerError, setProfileServerError] = useState<string | null>(
    null
  )

  const [subjectPairs, setSubjectPairs] = useState<TutorSubjectInput[]>(() =>
    tutor.subjects.map((subject) => ({
      subjectId: subject.subjectId,
      levelId: subject.levelId,
    }))
  )
  const [subjectServerError, setSubjectServerError] = useState<string | null>(
    null
  )

  const [availabilitySlots, setAvailabilitySlots] = useState<
    TutorAvailabilityFormSlot[]
  >(() =>
    tutor.availability.map((slot) => ({
      dayOfWeek: String(slot.dayOfWeek),
      startTime: slot.startTime,
      endTime: slot.endTime,
    }))
  )
  const [availabilityErrors, setAvailabilityErrors] = useState<
    Record<string, string>
  >({})
  const [availabilityServerError, setAvailabilityServerError] = useState<
    string | null
  >(null)

  function invalidateTutorQueries() {
    void queryClient.invalidateQueries({ queryKey: ["tutors"] })
  }

  const updateProfileMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateMyTutorProfile>[0]) =>
      isSelf
        ? updateMyTutorProfile(input)
        : updateTutorProfile(tutor.userId, input),
    onSuccess: () => {
      toast.success("Profil tutor berhasil disimpan.")
      invalidateTutorQueries()
    },
    onError: (error) => {
      setProfileServerError(getErrorMessage(error))
    },
  })

  const replaceSubjectsMutation = useMutation({
    mutationFn: (subjects: TutorSubjectInput[]) =>
      isSelf
        ? replaceMyTutorSubjects(subjects)
        : replaceTutorSubjects(tutor.userId, subjects),
    onSuccess: () => {
      toast.success("Kemampuan ajar berhasil disimpan.")
      invalidateTutorQueries()
    },
    onError: (error) => {
      setSubjectServerError(getErrorMessage(error))
    },
  })

  const replaceAvailabilityMutation = useMutation({
    mutationFn: (slots: Parameters<typeof replaceMyTutorAvailability>[0]) =>
      isSelf
        ? replaceMyTutorAvailability(slots)
        : replaceTutorAvailability(tutor.userId, slots),
    onSuccess: () => {
      toast.success("Ketersediaan waktu berhasil disimpan.")
      invalidateTutorQueries()
    },
    onError: (error) => {
      setAvailabilityServerError(getErrorMessage(error))
    },
  })

  function clearProfileErrors(...keys: string[]) {
    setProfileErrors((previous) => {
      const next = { ...previous }
      for (const key of keys) {
        delete next[key]
      }
      return next
    })
    setProfileServerError(null)
  }

  function updateProfileField(
    field: keyof TutorProfileFormValues,
    value: string
  ) {
    setProfileValues((previous) => ({ ...previous, [field]: value }))
    clearProfileErrors(field)
  }

  function updateCoordinates(latitude: string, longitude: string) {
    setProfileValues((previous) => ({ ...previous, latitude, longitude }))
    clearProfileErrors("latitude", "longitude")
  }

  function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileServerError(null)

    const result = tutorProfileFormSchema.safeParse(profileValues)
    if (!result.success) {
      setProfileErrors(mapZodErrors(result.error))
      return
    }

    setProfileErrors({})
    const data = result.data
    const hasCoordinates = data.latitude !== "" && data.longitude !== ""

    updateProfileMutation.mutate({
      bio: data.bio.trim() || null,
      lastEducation: data.lastEducation,
      address: data.address.trim() || null,
      latitude: hasCoordinates ? Number(data.latitude) : null,
      longitude: hasCoordinates ? Number(data.longitude) : null,
    })
  }

  function handleSubjectsChange(next: TutorSubjectInput[]) {
    setSubjectPairs(next)
    setSubjectServerError(null)
  }

  function handleSubjectsSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubjectServerError(null)
    replaceSubjectsMutation.mutate(subjectPairs)
  }

  function handleAvailabilityChange(next: TutorAvailabilityFormSlot[]) {
    setAvailabilitySlots(next)
    setAvailabilityErrors({})
    setAvailabilityServerError(null)
  }

  function handleAvailabilitySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAvailabilityServerError(null)

    const result = tutorAvailabilityFormSchema.safeParse({
      availability: availabilitySlots,
    })
    if (!result.success) {
      setAvailabilityErrors(mapZodErrors(result.error))
      return
    }

    setAvailabilityErrors({})
    replaceAvailabilityMutation.mutate(
      result.data.availability.map((slot) => ({
        dayOfWeek: Number(slot.dayOfWeek),
        startTime: slot.startTime,
        endTime: slot.endTime,
      }))
    )
  }

  const isProfileIncomplete =
    !tutor.bio ||
    !tutor.lastEducation ||
    tutor.latitude === null ||
    tutor.subjects.length === 0 ||
    tutor.availability.length === 0

  const isSavingProfile = updateProfileMutation.isPending
  const isSavingSubjects = replaceSubjectsMutation.isPending
  const isSavingAvailability = replaceAvailabilityMutation.isPending

  return (
    <div className="flex flex-col">
      {isSelf && isProfileIncomplete ? (
        <div className="mb-6 rounded-md border bg-muted/40 px-4 py-3 text-sm">
          <p className="font-medium">Profil tutor belum lengkap</p>
          <p className="mt-1 text-muted-foreground">
            Lengkapi bio, pendidikan terakhir, alamat dan titik lokasi,
            kemampuan ajar, serta ketersediaan waktu agar tutor dapat masuk
            kandidat pencocokan siswa.
          </p>
        </div>
      ) : null}

      {!isSelf ? (
        <FormSection
          title="Data Akun"
          description="Nama, email, dan nomor telepon mengikuti data akun yang dikelola Admin."
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="tutor-avatar">Foto</FieldLabel>
              <ProfileAvatarEditor
                name={tutor.name}
                avatarUrl={tutor.avatarUrl}
                inputId="tutor-avatar"
                onUpload={async (file) => {
                  const updated = await uploadUserAvatar(tutor.userId, file)
                  invalidateTutorQueries()
                  return updated
                }}
                onDelete={async () => {
                  const updated = await deleteUserAvatar(tutor.userId)
                  invalidateTutorQueries()
                  return updated
                }}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="tutor-name">Nama</FieldLabel>
                <Input id="tutor-name" value={tutor.name} readOnly />
              </Field>
              <Field>
                <FieldLabel htmlFor="tutor-email">Email</FieldLabel>
                <Input
                  id="tutor-email"
                  value={tutor.email ?? ""}
                  placeholder="—"
                  readOnly
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="tutor-phone">Nomor telepon</FieldLabel>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  id="tutor-phone"
                  value={tutor.phone ?? ""}
                  placeholder="—"
                  readOnly
                  className="sm:max-w-xs"
                />
                {tutor.phone && getWhatsAppUrl(tutor.phone) ? (
                  <a
                    href={getWhatsAppUrl(tutor.phone) ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({ variant: "link" })}
                  >
                    Hubungi di WhatsApp
                    <ExternalLinkIcon />
                  </a>
                ) : null}
              </div>
            </Field>
          </FieldGroup>
        </FormSection>
      ) : null}

      <FormSection
        title="Profil & Lokasi"
        description="Informasi singkat, pendidikan terakhir, serta alamat dan titik lokasi tempat tinggal atau lokasi mengajar."
      >
        <form noValidate onSubmit={handleProfileSubmit}>
          <FieldGroup>
            <Field data-invalid={Boolean(profileErrors.bio)}>
              <FieldLabel htmlFor="tutor-bio">Bio singkat</FieldLabel>
              <Textarea
                id="tutor-bio"
                placeholder="Contoh: Tutor matematika dan fisika untuk jenjang SMP dan SMA"
                value={profileValues.bio}
                disabled={isSavingProfile}
                aria-invalid={Boolean(profileErrors.bio)}
                onChange={(event) =>
                  updateProfileField("bio", event.target.value)
                }
              />
              {profileErrors.bio ? (
                <FieldError>{profileErrors.bio}</FieldError>
              ) : null}
            </Field>

            <Field data-invalid={Boolean(profileErrors.lastEducation)}>
              <FieldLabel htmlFor="tutor-last-education">
                Pendidikan terakhir
              </FieldLabel>
              <Input
                id="tutor-last-education"
                placeholder="Contoh: S1 Teknik Informatika Universitas Negeri Surabaya"
                value={profileValues.lastEducation}
                disabled={isSavingProfile}
                aria-invalid={Boolean(profileErrors.lastEducation)}
                onChange={(event) =>
                  updateProfileField("lastEducation", event.target.value)
                }
              />
              {profileErrors.lastEducation ? (
                <FieldError>{profileErrors.lastEducation}</FieldError>
              ) : null}
            </Field>

            <Field data-invalid={Boolean(profileErrors.address)}>
              <FieldLabel htmlFor="tutor-address">Alamat lengkap</FieldLabel>
              <Textarea
                id="tutor-address"
                placeholder="Jalan, nomor rumah, RT/RW, kelurahan, dan kecamatan"
                value={profileValues.address}
                disabled={isSavingProfile}
                aria-invalid={Boolean(profileErrors.address)}
                onChange={(event) =>
                  updateProfileField("address", event.target.value)
                }
              />
              {profileErrors.address ? (
                <FieldError>{profileErrors.address}</FieldError>
              ) : null}
            </Field>

            <LocationInput
              latitude={profileValues.latitude}
              longitude={profileValues.longitude}
              latitudeError={profileErrors.latitude}
              longitudeError={profileErrors.longitude}
              disabled={isSavingProfile}
              optional
              label="Titik lokasi tutor"
              description="Klik peta atau geser marker untuk menentukan lokasi tutor. Kosongkan bila belum tersedia."
              onChange={updateCoordinates}
            />

            <ServerError message={profileServerError} />

            <div className="flex justify-end">
              <Button type="submit" disabled={isSavingProfile}>
                {isSavingProfile ? "Menyimpan..." : "Simpan profil"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </FormSection>

      <FormSection
        title="Kemampuan Ajar"
        description="Pilih pasangan mata pelajaran dan jenjang yang mampu diajar. Perubahan akan menggantikan seluruh daftar yang tersimpan."
      >
        <form noValidate onSubmit={handleSubjectsSubmit}>
          <FieldGroup>
            <Field data-invalid={Boolean(subjectServerError)}>
              <FieldLabel>Mata pelajaran & jenjang</FieldLabel>
              <TutorSubjectSelector
                value={subjectPairs}
                selectedDetails={tutor.subjects}
                onChange={handleSubjectsChange}
                disabled={isSavingSubjects}
              />
            </Field>

            <ServerError message={subjectServerError} />

            <div className="flex justify-end">
              <Button type="submit" disabled={isSavingSubjects}>
                {isSavingSubjects ? "Menyimpan..." : "Simpan kemampuan ajar"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </FormSection>

      <FormSection
        title="Ketersediaan Waktu"
        description="Atur hari dan rentang jam mengajar tutor. Slot pada hari yang sama tidak boleh saling tumpang tindih."
      >
        <form noValidate onSubmit={handleAvailabilitySubmit}>
          <FieldGroup>
            <Field data-invalid={Boolean(availabilityErrors.availability)}>
              <FieldLabel>Slot ketersediaan</FieldLabel>
              <TutorAvailabilityEditor
                slots={availabilitySlots}
                onChange={handleAvailabilityChange}
                errors={availabilityErrors}
                disabled={isSavingAvailability}
              />
            </Field>

            <ServerError message={availabilityServerError} />

            <div className="flex justify-end">
              <Button type="submit" disabled={isSavingAvailability}>
                {isSavingAvailability ? "Menyimpan..." : "Simpan ketersediaan"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </FormSection>
    </div>
  )
}
