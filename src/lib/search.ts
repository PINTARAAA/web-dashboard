import { z } from "zod"

export const landingSearchSchema = z.object({
  ref: z.string().optional().catch(undefined),
})

export const loginSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
})

export const signupSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
  ref: z.string().optional().catch(undefined),
})

export const resetPasswordSearchSchema = z.object({
  token: z.string().optional().catch(undefined),
})

export const usersSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum([
      "name",
      "email",
      "phone",
      "role",
      "status",
      "createdAt",
      "updatedAt",
    ])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  role: z.enum(["ADMIN", "TUTOR", "PARENT"]).optional().catch(undefined),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional().catch(undefined),
})

export const registrationsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum(["createdAt", "submittedAt", "updatedAt", "status"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  workflowStatus: z
    .enum(["PENDING_VERIFICATION", "TUTOR_OFFERING", "COMPLETED", "REJECTED"])
    .optional()
    .catch(undefined),
  gradeId: z.string().optional().catch(undefined),
})

export const studentsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum(["name", "createdAt", "updatedAt"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  gradeId: z.string().optional().catch(undefined),
})

export const tutorsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum(["name", "email", "phone", "status", "createdAt", "updatedAt"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  subjectId: z.string().optional().catch(undefined),
  levelId: z.string().optional().catch(undefined),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional().catch(undefined),
})

export const subjectsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum(["code", "name", "isActive", "createdAt", "updatedAt"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  levelId: z.string().optional().catch(undefined),
  isActive: z.enum(["true", "false"]).optional().catch(undefined),
})

export const matchingSearchSchema = z.object({
  maxDistanceKm: z.number().min(0).optional().catch(undefined),
})

export const offersSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  status: z
    .enum(["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"])
    .optional()
    .catch(undefined),
  registrationId: z.string().optional().catch(undefined),
})

export const sessionsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum([
      "sessionDate",
      "startTime",
      "studentName",
      "tutorName",
      "status",
      "pricePerSession",
      "tutorFee",
      "createdAt",
    ])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  status: z
    .enum([
      "SCHEDULED",
      "PENDING_VERIFICATION",
      "COMPLETED",
      "ABSENT",
      "CANCELLED",
    ])
    .optional()
    .catch(undefined),
  dateFrom: z.string().optional().catch(undefined),
  dateTo: z.string().optional().catch(undefined),
  studentId: z.string().optional().catch(undefined),
  tutorId: z.string().optional().catch(undefined),
  subjectId: z.string().optional().catch(undefined),
  verificationStatus: z
    .enum(["PARENT_PENDING", "VERIFIED"])
    .optional()
    .catch(undefined),
})

const invoicePeriodSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .optional()
  .catch(undefined)

export const invoicesSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum(["issuedAt", "period", "total", "status", "dueDate", "invoiceNumber"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  period: invoicePeriodSchema,
  status: z.enum(["ISSUED", "PAID"]).optional().catch(undefined),
})

export const payoutsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
  sortBy: z
    .enum(["issuedAt", "period", "total", "status"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  period: invoicePeriodSchema,
  status: z.enum(["ISSUED", "PAID"]).optional().catch(undefined),
})

export const lessonRequestsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  sortBy: z
    .enum(["createdAt", "updatedAt", "effectiveFrom", "type", "status"])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(["asc", "desc"]).optional().catch(undefined),
  status: z
    .enum([
      "PENDING_RESPONSE",
      "PENDING_ADMIN",
      "APPROVED",
      "REJECTED",
      "CANCELLED",
      "EXPIRED",
    ])
    .optional()
    .catch(undefined),
  type: z
    .enum(["SCHEDULE_CHANGE", "LEAVE", "LEAVE_CHANGE", "TERMINATION"])
    .optional()
    .catch(undefined),
  createdFrom: z.string().optional().catch(undefined),
  createdTo: z.string().optional().catch(undefined),
})

export const notificationsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  filter: z.enum(["all", "unread"]).optional().catch(undefined),
})

export const activitiesSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  limit: z.number().int().min(1).max(100).optional().catch(undefined),
  action: z
    .enum([
      "REQUEST_CREATED",
      "REQUEST_COUNTER_OFFERED",
      "REQUEST_ACCEPTED",
      "REQUEST_REJECTED",
      "REQUEST_CANCELLED",
      "REQUEST_EXPIRED",
      "REQUEST_ADMIN_APPROVED",
      "REQUEST_ADMIN_REJECTED",
      "REQUEST_REVOKED",
      "ADJUSTMENT_CREATED",
      "ADJUSTMENT_UPDATED",
      "ADJUSTMENT_CANCELLED",
      "TUTOR_OFFER_SUPERSEDED",
      "TUTOR_OFFER_CANCELLED",
      "STUDENT_CREATED",
      "STUDENT_UPDATED",
      "STUDENT_LEVEL_CHANGED",
    ])
    .optional()
    .catch(undefined),
  dateFrom: z.string().optional().catch(undefined),
  dateTo: z.string().optional().catch(undefined),
  requestId: z.string().optional().catch(undefined),
  studentId: z.string().optional().catch(undefined),
  scheduleSlotId: z.string().optional().catch(undefined),
})

export type LandingSearch = z.output<typeof landingSearchSchema>
export type LoginSearch = z.output<typeof loginSearchSchema>
export type SignupSearch = z.output<typeof signupSearchSchema>
export type UsersSearch = z.output<typeof usersSearchSchema>
export type RegistrationsSearch = z.output<typeof registrationsSearchSchema>
export type StudentsSearch = z.output<typeof studentsSearchSchema>
export type TutorsSearch = z.output<typeof tutorsSearchSchema>
export type SubjectsSearch = z.output<typeof subjectsSearchSchema>
export type MatchingSearch = z.output<typeof matchingSearchSchema>
export type OffersSearch = z.output<typeof offersSearchSchema>
export type SessionsSearch = z.output<typeof sessionsSearchSchema>
export type InvoicesSearch = z.output<typeof invoicesSearchSchema>
export type PayoutsSearch = z.output<typeof payoutsSearchSchema>
export type LessonRequestsSearch = z.output<typeof lessonRequestsSearchSchema>
export type ActivitiesSearch = z.output<typeof activitiesSearchSchema>
export type NotificationsSearch = z.output<typeof notificationsSearchSchema>
