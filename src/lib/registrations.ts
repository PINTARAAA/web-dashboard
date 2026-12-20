import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"
import type { CreateStudentInput, StudentGender } from "@/lib/students"

export type RegistrationStatus = "PENDING" | "VERIFIED" | "REJECTED"
export type RegistrationWorkflowStatus =
  "PENDING_VERIFICATION" | "TUTOR_OFFERING" | "COMPLETED" | "REJECTED"

export type RegistrationSortKey =
  "createdAt" | "submittedAt" | "updatedAt" | "status"

export type RegistrationSummary = {
  id: string
  status: RegistrationStatus
  workflowStatus: RegistrationWorkflowStatus
  sessionsPerWeek: number
  studentId: string
  studentName: string
  studentAvatarUrl?: string | null
  gradeId: string
  gradeName: string
  levelId: string
  levelCode: string
  levelName: string
  parentId: string
  parentName: string
  parentAvatarUrl?: string | null
  submittedAt: string
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
}

export type RegistrationSubject = {
  id: string
  code: string
  name: string
}

export type RegistrationScheduleSlot = {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string
  subjects: RegistrationSubject[]
  tutor: { id: string; name: string; avatarUrl?: string | null } | null
}

export type RegistrationDetail = {
  id: string
  status: RegistrationStatus
  workflowStatus: RegistrationWorkflowStatus
  sessionsPerWeek: number
  rejectionReason: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  submittedAt: string
  createdAt: string
  updatedAt: string
  parent: {
    id: string
    name: string
    avatarUrl?: string | null
    email: string | null
    phone: string | null
  }
  student: {
    id: string
    parentId: string
    name: string
    avatarUrl?: string | null
    gender: StudentGender
    birthDate: string
    schoolName: string
    gradeId: string
    grade: {
      id: string
      name: string
      levelId: string
      levelCode: string
      levelName: string
    }
    address: string
    latitude: number
    longitude: number
    identityNotes: string | null
  }
  scheduleSlots: RegistrationScheduleSlot[]
}

export type RegistrationListResponse = {
  data: RegistrationSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type RegistrationListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: RegistrationSortKey
  sortOrder?: "asc" | "desc"
  status?: RegistrationStatus
  workflowStatus?: RegistrationWorkflowStatus
  gradeId?: string
}

export type ScheduleSlotInput = {
  dayOfWeek: number
  startTime: string
  subjectIds: string[]
}

export type CreateRegistrationInput =
  | {
      parentId?: string
      studentId: string
      scheduleSlots: ScheduleSlotInput[]
    }
  | {
      parentId?: string
      student: CreateStudentInput
      scheduleSlots: ScheduleSlotInput[]
    }

export type UpdateRegistrationInput = {
  scheduleSlots?: ScheduleSlotInput[]
}

export const registrationStatusLabels: Record<RegistrationStatus, string> = {
  PENDING: "Menunggu Verifikasi",
  VERIFIED: "Terverifikasi",
  REJECTED: "Ditolak",
}

export const registrationWorkflowStatusLabels: Record<
  RegistrationWorkflowStatus,
  string
> = {
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  TUTOR_OFFERING: "Penawaran Tutor",
  COMPLETED: "Selesai",
  REJECTED: "Ditolak",
}

export const studentGenderLabels: Record<StudentGender, string> = {
  MALE: "Laki-laki",
  FEMALE: "Perempuan",
}

export const dayOfWeekLabels: Record<number, string> = {
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
  7: "Minggu",
}

function toQuery(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

export function listRegistrations(params: RegistrationListParams = {}) {
  return apiFetch<RegistrationListResponse>(
    `/registrations${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      status: params.status,
      workflowStatus: params.workflowStatus,
      gradeId: params.gradeId,
    })}`
  )
}

export function getRegistration(id: string) {
  return apiFetch<RegistrationDetail>(`/registrations/${id}`)
}

export function createRegistration(input: CreateRegistrationInput) {
  return apiFetch<RegistrationDetail>("/registrations", {
    method: "POST",
    body: input,
  })
}

export function updateRegistration(id: string, input: UpdateRegistrationInput) {
  return apiFetch<RegistrationDetail>(`/registrations/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function resubmitRegistration(id: string) {
  return apiFetch<RegistrationDetail>(`/registrations/${id}/resubmit`, {
    method: "POST",
  })
}

export function verifyRegistration(id: string) {
  return apiFetch<RegistrationDetail>(`/registrations/${id}/verify`, {
    method: "POST",
  })
}

export function rejectRegistration(id: string, reason: string) {
  return apiFetch<RegistrationDetail>(`/registrations/${id}/reject`, {
    method: "POST",
    body: { reason },
  })
}

export function registrationsQuery(params: RegistrationListParams) {
  return queryOptions({
    queryKey: ["registrations", params],
    queryFn: offlineAwareQueryFn(() => listRegistrations(params)),
  })
}

export function registrationQuery(id: string) {
  return queryOptions({
    queryKey: ["registrations", id],
    queryFn: offlineAwareQueryFn(() => getRegistration(id)),
  })
}

export type { CreateStudentInput, StudentGender }
export type UpdateStudentInput = Partial<CreateStudentInput>
