import { z } from "zod"

const numericString = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .refine(
      (value) => value !== "" && !Number.isNaN(Number(value)) && Number(value) >= 0,
      `${label} tidak valid.`
    )

const optionalNumericString = (label: string) =>
  z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0),
      `${label} tidak valid.`
    )

const codeSchema = z
  .string()
  .trim()
  .min(1, "Kode wajib diisi.")
  .max(50, "Kode maksimal 50 karakter.")

export const educationLevelSchema = z.object({
  code: codeSchema,
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(120, "Nama maksimal 120 karakter."),
  description: z
    .string()
    .trim()
    .max(500, "Deskripsi maksimal 500 karakter."),
  isActive: z.boolean(),
})

export const gradeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(120, "Nama maksimal 120 karakter."),
})

export const tariffSchema = z.object({
  pricePerSession: numericString("Harga per sesi"),
  tutorFee: numericString("Honor tutor"),
  sessionDurationMinutes: optionalNumericString("Durasi sesi"),
  effectiveFrom: z
    .string()
    .trim()
    .min(1, "Tanggal berlaku wajib diisi."),
})

export const subjectSchema = z.object({
  code: codeSchema,
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(120, "Nama maksimal 120 karakter."),
  levelIds: z.array(z.string()).min(1, "Pilih minimal satu jenjang."),
  isActive: z.boolean(),
})

export type EducationLevelValues = z.input<typeof educationLevelSchema>
export type GradeValues = z.input<typeof gradeSchema>
export type TariffValues = z.input<typeof tariffSchema>
export type SubjectValues = z.input<typeof subjectSchema>
