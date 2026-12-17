import { z } from "zod"

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

const requiredText = (label: string, min = 1, max?: number) => {
  const schema = z
    .string()
    .trim()
    .min(min, `${label} minimal ${min} karakter.`)

  return max
    ? schema.max(max, `${label} maksimal ${max} karakter.`)
    : schema
}

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`)
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    )
  }, "Tanggal tidak valid.")

const coordinateSchema = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .refine((value) => {
      const number = Number(value)
      return Number.isFinite(number) && number >= min && number <= max
    }, `${label} harus di antara ${min} dan ${max}.`)

export const scheduleSlotFormSchema = z.object({
  dayOfWeek: z
    .string()
    .refine((value) => /^[1-7]$/.test(value), "Pilih hari yang valid."),
  startTime: z
    .string()
    .refine((value) => timePattern.test(value), "Format jam harus HH:mm."),
  subjectIds: z.array(z.string()).min(1, "Pilih minimal satu mata pelajaran."),
})

export const registrationFormSchema = z.object({
  parentId: z.string(),
  student: z.object({
    name: requiredText("Nama siswa", 2, 120),
    gender: z.enum(["MALE", "FEMALE"], {
      message: "Pilih jenis kelamin.",
    }),
    birthDate: dateOnlySchema,
    schoolName: requiredText("Nama sekolah", 1, 160),
    levelId: z.string().min(1, "Pilih jenjang pendidikan."),
    gradeId: z.string().min(1, "Pilih kelas."),
    address: requiredText("Alamat", 1),
    latitude: coordinateSchema("Latitude", -90, 90),
    longitude: coordinateSchema("Longitude", -180, 180),
    identityNotes: z.string(),
  }),
  scheduleSlots: z
    .array(scheduleSlotFormSchema)
    .min(1, "Tambahkan minimal satu slot jadwal.")
    .max(7, "Maksimal 7 slot jadwal."),
})

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>
export type ScheduleSlotFormValues = z.infer<typeof scheduleSlotFormSchema>
