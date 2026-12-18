import { z } from "zod"

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

const optionalCoordinateSchema = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((value) => {
      if (value === "") {
        return true
      }
      const number = Number(value)
      return Number.isFinite(number) && number >= min && number <= max
    }, `${label} harus di antara ${min} dan ${max}.`)

export const tutorProfileFormSchema = z
  .object({
    bio: z.string(),
    lastEducation: z
      .string()
      .trim()
      .min(1, "Pendidikan terakhir wajib diisi.")
      .max(160, "Pendidikan terakhir maksimal 160 karakter."),
    address: z.string(),
    latitude: optionalCoordinateSchema("Latitude", -90, 90),
    longitude: optionalCoordinateSchema("Longitude", -180, 180),
  })
  .superRefine((values, context) => {
    const hasLatitude = values.latitude.trim() !== ""
    const hasLongitude = values.longitude.trim() !== ""

    if (hasLatitude !== hasLongitude) {
      context.addIssue({
        code: "custom",
        path: [hasLatitude ? "longitude" : "latitude"],
        message: "Isi latitude dan longitude keduanya atau kosongkan keduanya.",
      })
    }
  })

export const tutorAvailabilitySlotFormSchema = z
  .object({
    dayOfWeek: z
      .string()
      .refine((value) => /^[1-7]$/.test(value), "Pilih hari yang valid."),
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

export const tutorAvailabilityFormSchema = z
  .object({
    availability: z.array(tutorAvailabilitySlotFormSchema),
  })
  .superRefine((values, context) => {
    const byDay = new Map<
      string,
      Array<{ index: number; startTime: string; endTime: string }>
    >()

    values.availability.forEach((slot, index) => {
      if (!/^[1-7]$/.test(slot.dayOfWeek)) {
        return
      }
      const list = byDay.get(slot.dayOfWeek) ?? []
      list.push({
        index,
        startTime: slot.startTime,
        endTime: slot.endTime,
      })
      byDay.set(slot.dayOfWeek, list)
    })

    for (const daySlots of byDay.values()) {
      const sorted = [...daySlots].sort(
        (a, b) =>
          a.startTime.localeCompare(b.startTime) ||
          a.endTime.localeCompare(b.endTime)
      )
      for (let index = 1; index < sorted.length; index += 1) {
        const previous = sorted[index - 1]!
        const current = sorted[index]!
        if (
          timePattern.test(previous.endTime) &&
          timePattern.test(current.startTime) &&
          current.startTime < previous.endTime
        ) {
          context.addIssue({
            code: "custom",
            path: ["availability", current.index, "startTime"],
            message:
              "Slot ketersediaan waktu tidak boleh saling tumpang tindih.",
          })
        }
      }
    }
  })

export type TutorProfileFormValues = z.infer<typeof tutorProfileFormSchema>
export type TutorAvailabilitySlotFormValues = z.infer<
  typeof tutorAvailabilitySlotFormSchema
>
export type TutorAvailabilityFormValues = z.infer<
  typeof tutorAvailabilityFormSchema
>
