import { z } from "zod"

import {
  dateOnlySchema,
  requiredText,
  studentProfileFieldsSchema,
} from "@/lib/schemas/students"

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

export const scheduleSlotFormSchema = z.object({
  dayOfWeek: z
    .string()
    .refine((value) => /^[1-7]$/.test(value), "Pilih hari yang valid."),
  startTime: z
    .string()
    .refine((value) => timePattern.test(value), "Format jam harus HH:mm."),
  subjectIds: z.array(z.string()).min(1, "Pilih minimal satu mata pelajaran."),
})

const rawStudentFormSchema = z.object({
  name: z.string(),
  gender: z.enum(["MALE", "FEMALE"], {
    message: "Pilih jenis kelamin.",
  }),
  birthDate: z.string(),
  schoolName: z.string(),
  levelId: z.string(),
  gradeId: z.string(),
  address: z.string(),
  latitude: z.string(),
  longitude: z.string(),
  identityNotes: z.string(),
})

export const registrationFormSchema = z
  .object({
    parentId: z.string(),
    studentMode: z.enum(["EXISTING", "NEW"]),
    studentId: z.string(),
    student: rawStudentFormSchema,
    scheduleSlots: z
      .array(scheduleSlotFormSchema)
      .min(1, "Tambahkan minimal satu slot jadwal.")
      .max(7, "Maksimal 7 slot jadwal."),
  })
  .superRefine((values, ctx) => {
    if (values.studentMode === "EXISTING") {
      if (!values.studentId.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["studentId"],
          message: "Pilih siswa terdaftar.",
        })
      }
      return
    }

    const parsed = studentProfileFieldsSchema.safeParse(values.student)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ["student", ...issue.path],
        })
      }
    }
  })

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>
export type ScheduleSlotFormValues = z.infer<typeof scheduleSlotFormSchema>

export { dateOnlySchema, requiredText }
