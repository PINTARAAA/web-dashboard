import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"

export type LessonSessionStatus =
  | "SCHEDULED"
  | "COMPLETED"
  | "ABSENT"
  | "CANCELLED"

export type AttendanceStatus = "COMPLETED" | "ABSENT" | "CANCELLED"

export type LessonSession = {
  id: string
  assignmentId: string
  scheduleSlotId: string | null
  studentId: string
  studentName: string
  tutorId: string
  tutorName: string
  sessionDate: string
  startTime: string
  status: LessonSessionStatus
  subjects: Array<{ id: string; name: string }>
  recordedBy: string | null
  recordedAt: string | null
  tariffId: string | null
  pricePerSession: number | null
  tutorFee: number | null
  institutionFee: number | null
  sessionDurationMinutes: number | null
  createdAt: string
  updatedAt: string
}

export type SessionListResponse = {
  data: LessonSession[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type SessionListParams = {
  page?: number
  limit?: number
  assignmentId?: string
  status?: LessonSessionStatus
  dateFrom?: string
  dateTo?: string
  studentId?: string
}

export type CreateSessionInput = {
  sessionDate: string
  startTime: string
  subjectIds: string[]
}

export type UpdateSessionScheduleInput = {
  sessionDate?: string
  startTime?: string
  subjectIds?: string[]
}

export type LessonScheduleSubject = {
  id: string
  name: string
}

export type LessonScheduleSlot = {
  id: string
  registrationSlotId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  subjects: LessonScheduleSubject[]
}

export type LessonSchedule = {
  id: string
  assignmentId: string
  isActive: boolean
  slots: LessonScheduleSlot[]
  createdAt: string
  updatedAt: string
}

export const sessionStatusLabels: Record<LessonSessionStatus, string> = {
  SCHEDULED: "Terjadwal",
  COMPLETED: "Terlaksana",
  ABSENT: "Tidak Hadir",
  CANCELLED: "Dibatalkan",
}

export const attendanceStatusLabels: Record<AttendanceStatus, string> = {
  COMPLETED: "Terlaksana",
  ABSENT: "Tidak Hadir",
  CANCELLED: "Dibatalkan",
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

export function listSessions(params: SessionListParams = {}) {
  return apiFetch<SessionListResponse>(
    `/sessions${toQuery({
      page: params.page,
      limit: params.limit,
      assignmentId: params.assignmentId,
      status: params.status,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      studentId: params.studentId,
    })}`
  )
}

export function getSession(id: string) {
  return apiFetch<LessonSession>(`/sessions/${id}`)
}

export function createSession(
  assignmentId: string,
  input: CreateSessionInput
) {
  return apiFetch<LessonSession>(`/assignments/${assignmentId}/sessions`, {
    method: "POST",
    body: input,
  })
}

export function updateSessionSchedule(
  id: string,
  input: UpdateSessionScheduleInput
) {
  return apiFetch<LessonSession>(`/sessions/${id}/schedule`, {
    method: "PATCH",
    body: input,
  })
}

export function updateSessionAttendance(id: string, status: AttendanceStatus) {
  return apiFetch<LessonSession>(`/sessions/${id}/attendance`, {
    method: "PATCH",
    body: { status },
  })
}

export function getLessonSchedule(assignmentId: string) {
  return apiFetch<LessonSchedule | null>(
    `/assignments/${assignmentId}/schedule`
  )
}

export function sessionsQuery(params: SessionListParams = {}) {
  return queryOptions({
    queryKey: ["sessions", params],
    queryFn: () => listSessions(params),
  })
}

export function sessionQuery(id: string) {
  return queryOptions({
    queryKey: ["sessions", "detail", id],
    queryFn: () => getSession(id),
  })
}

export function lessonScheduleQuery(assignmentId: string) {
  return queryOptions({
    queryKey: ["assignments", "schedule", assignmentId],
    queryFn: () => getLessonSchedule(assignmentId),
  })
}
