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

export const scheduleSlotFormSchema = z
  .object({
    dayOfWeek: z
      .string()
      .refine(
        (value) => /^[1-7]$/.test(value),
        "Pilih hari yang valid."
      ),
    startTime: z
      .string()
      .refine((value) => timePattern.test(value), "Format jam harus HH:mm."),
    endTime: z
      .string()
      .refine((value) => timePattern.test(value), "Format jam harus HH:mm."),
  })
  .superRefine((slot, context) => {
    if (
      timePattern.test(slot.startTime) &&
      timePattern.test(slot.endTime) &&
      slot.endTime <= slot.startTime
    ) {
      context.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "Waktu selesai harus lebih besar dari waktu mulai.",
      })
    }
  })

export const registrationFormSchema = z
  .object({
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
    sessionsPerWeek: z
      .string()
      .refine(
        (value) => {
          const number = Number(value)
          return Number.isInteger(number) && number >= 1 && number <= 7
        },
        "Frekuensi harus 1-7 sesi per minggu."
      ),
    subjects: z
      .array(z.string())
      .min(1, "Pilih minimal satu mata pelajaran."),
    scheduleSlots: z
      .array(scheduleSlotFormSchema)
      .min(1, "Tambahkan minimal satu slot jadwal."),
  })
  .superRefine((values, context) => {
    const sessions = Number(values.sessionsPerWeek)
    if (
      Number.isInteger(sessions) &&
      values.scheduleSlots.length < sessions
    ) {
      context.addIssue({
        code: "custom",
        path: ["scheduleSlots"],
        message: `Jumlah slot jadwal minimal ${sessions} sesuai frekuensi sesi per minggu.`,
      })
    }
  })

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>
export type ScheduleSlotFormValues = z.infer<typeof scheduleSlotFormSchema>
