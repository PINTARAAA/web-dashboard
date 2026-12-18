import { z } from "zod"

export const requiredText = (label: string, min = 1, max?: number) => {
  const schema = z
    .string()
    .trim()
    .min(min, `${label} minimal ${min} karakter.`)

  return max
    ? schema.max(max, `${label} maksimal ${max} karakter.`)
    : schema
}

export const dateOnlySchema = z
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

export const coordinateSchema = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .refine((value) => {
      const number = Number(value)
      return Number.isFinite(number) && number >= min && number <= max
    }, `${label} harus di antara ${min} dan ${max}.`)

export const studentProfileFieldsSchema = z.object({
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
})

export const createStudentFormSchema = studentProfileFieldsSchema
export const updateStudentFormSchema = studentProfileFieldsSchema

export type StudentProfileFormValues = z.infer<
  typeof studentProfileFieldsSchema
>
export type CreateStudentFormValues = z.infer<typeof createStudentFormSchema>
export type UpdateStudentFormValues = z.infer<typeof updateStudentFormSchema>
