import { queryOptions } from "@tanstack/react-query"

import { apiFetch, apiFetchBlob } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"
import type {
  EffectiveScheduleState,
  ScheduleSlotAdjustment,
} from "@/lib/lesson-requests"

export type LessonSessionStatus =
  "SCHEDULED" | "PENDING_VERIFICATION" | "COMPLETED" | "ABSENT" | "CANCELLED"

export type AttendanceOutcome = "PRESENT" | "ABSENT" | "CANCELLED"

export const MAX_SESSION_RATING = 5
export const SESSION_RATING_COMMENT_MAX_LENGTH = 500
export const SESSION_RATING_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

export type SessionRatingInput = {
  rating: number
  comment?: string
}

export type AttendanceCorrectionStatus =
  "PENDING_VERIFICATION" | "COMPLETED" | "ABSENT" | "CANCELLED"

export type LessonSession = {
  id: string
  assignmentId: string
  scheduleSlotId: string | null
  scheduleAdjustmentId: string | null
  studentId: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorId: string
  tutorName: string
  tutorAvatarUrl?: string | null
  sessionDate: string
  startTime: string
  endTime: string | null
  status: LessonSessionStatus
  material: string | null
  hasPhoto: boolean
  subjects: Array<{ id: string; name: string }>
  recordedBy: string | null
  recordedAt: string | null
  tutorVerifiedBy: string | null
  tutorVerifiedAt: string | null
  parentVerifiedBy: string | null
  parentVerifiedAt: string | null
  parentRating: number | null
  parentRatingComment: string | null
  parentRatedAt: string | null
  parentRatingUpdatedAt: string | null
  parentRatingEditCount: number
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

export type SessionSortKey =
  | "sessionDate"
  | "startTime"
  | "studentName"
  | "tutorName"
  | "status"
  | "pricePerSession"
  | "tutorFee"
  | "createdAt"

export type SessionVerificationStatus = "PARENT_PENDING" | "VERIFIED"

export type SessionListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: SessionSortKey
  sortOrder?: "asc" | "desc"
  assignmentId?: string
  scheduleSlotId?: string
  status?: LessonSessionStatus
  dateFrom?: string
  dateTo?: string
  studentId?: string
  tutorId?: string
  subjectId?: string
  verificationStatus?: SessionVerificationStatus
}

export type SessionFilterOption = {
  id: string
  name: string
  avatarUrl?: string | null
}

export type SessionFilterOptions = {
  students: SessionFilterOption[]
  tutors: SessionFilterOption[]
  subjects: SessionFilterOption[]
}

export type SubmitAttendanceInput = {
  sessionDate: string
  status: AttendanceOutcome
  material?: string
  photo?: File | null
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
  adjustments: ScheduleSlotAdjustment[]
  effectiveState: EffectiveScheduleState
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
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  COMPLETED: "Terlaksana",
  ABSENT: "Tidak Hadir",
  CANCELLED: "Dibatalkan",
}

export const attendanceStatusLabels: Record<AttendanceOutcome, string> = {
  PRESENT: "Terlaksana",
  ABSENT: "Tidak Hadir",
  CANCELLED: "Dibatalkan",
}

export const sessionVerificationStatusLabels: Record<
  SessionVerificationStatus,
  string
> = {
  PARENT_PENDING: "Menunggu Verifikasi Wali",
  VERIFIED: "Sudah Diverifikasi",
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
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      assignmentId: params.assignmentId,
      scheduleSlotId: params.scheduleSlotId,
      status: params.status,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      studentId: params.studentId,
      tutorId: params.tutorId,
      subjectId: params.subjectId,
      verificationStatus: params.verificationStatus,
    })}`
  )
}

export function listSessionFilterOptions() {
  return apiFetch<SessionFilterOptions>("/sessions/filter-options")
}

export function getSession(id: string) {
  return apiFetch<LessonSession>(`/sessions/${id}`)
}

export function submitAttendance(
  scheduleSlotId: string,
  input: SubmitAttendanceInput
) {
  const formData = new FormData()
  formData.set("sessionDate", input.sessionDate)
  formData.set("status", input.status)
  if (input.material) {
    formData.set("material", input.material)
  }
  if (input.photo) {
    formData.set("photo", input.photo)
  }

  return apiFetch<LessonSession>(
    `/schedule-slots/${scheduleSlotId}/attendance`,
    {
      method: "POST",
      body: formData,
    }
  )
}

export function verifySession(
  id: string,
  input: Partial<SessionRatingInput> = {}
) {
  return apiFetch<LessonSession>(`/sessions/${id}/verify`, {
    method: "POST",
    body: input,
  })
}

export function rateSession(id: string, input: SessionRatingInput) {
  return apiFetch<LessonSession>(`/sessions/${id}/rating`, {
    method: "PATCH",
    body: input,
  })
}

export function fetchSessionPhoto(id: string) {
  return apiFetchBlob(`/sessions/${id}/photo`)
}

export function updateSessionAttendance(
  id: string,
  status: AttendanceCorrectionStatus
) {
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
    queryFn: offlineAwareQueryFn(() => listSessions(params)),
  })
}

export function sessionFilterOptionsQuery() {
  return queryOptions({
    queryKey: ["sessions", "filter-options"],
    queryFn: offlineAwareQueryFn(listSessionFilterOptions),
    staleTime: 5 * 60 * 1000,
  })
}

export function sessionQuery(id: string) {
  return queryOptions({
    queryKey: ["sessions", "detail", id],
    queryFn: offlineAwareQueryFn(() => getSession(id)),
  })
}

export function sessionPhotoQuery(id: string) {
  return queryOptions({
    queryKey: ["sessions", "photo", id],
    queryFn: offlineAwareQueryFn(() => fetchSessionPhoto(id)),
    staleTime: 5 * 60 * 1000,
  })
}

export function lessonScheduleQuery(assignmentId: string) {
  return queryOptions({
    queryKey: ["assignments", "schedule", assignmentId],
    queryFn: offlineAwareQueryFn(() => getLessonSchedule(assignmentId)),
  })
}
