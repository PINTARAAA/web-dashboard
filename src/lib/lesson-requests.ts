import { queryOptions, type QueryClient } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"
import { dayOfWeekLabels } from "@/lib/registrations"
import { addDaysDateOnly, formatDateOnly, todayUtcDateOnly } from "@/lib/utils"

export type LessonRequestType =
  "SCHEDULE_CHANGE" | "LEAVE" | "LEAVE_CHANGE" | "TERMINATION"

export type LessonRequestStatus =
  | "PENDING_RESPONSE"
  | "PENDING_ADMIN"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "EXPIRED"

export type ScheduleChangeMode = "TEMPORARY" | "PERMANENT"
export type LeaveChangeAction = "SHORTEN" | "CANCEL"

export type LessonRequestWarningCode =
  "STUDENT_SLOT_CONFLICT" | "TUTOR_SLOT_CONFLICT" | "TUTOR_UNAVAILABLE"

export type LessonRequestWarning = {
  code: LessonRequestWarningCode
  message: string
  relatedScheduleSlotId?: string
}

export type LessonRequestParty = {
  id: string
  name: string
  avatarUrl?: string | null
  role: "PARENT" | "TUTOR"
}

export type LessonRequestScheduleSlot = {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string
  subjects: Array<{ id: string; name: string }>
}

export type SlotAdjustmentKind =
  "TEMPORARY_CHANGE" | "PERMANENT_CHANGE" | "LEAVE" | "TERMINATION"

export type SlotAdjustmentStatus = "ACTIVE" | "CANCELLED"

export type ScheduleSlotAdjustment = {
  id: string
  scheduleSlotId: string
  requestId: string
  kind: SlotAdjustmentKind
  status: SlotAdjustmentStatus
  effectiveFrom: string
  effectiveTo: string | null
  newDayOfWeek: number | null
  newStartTime: string | null
  newEndTime: string | null
  cancelledBy: string | null
  cancelledAt: string | null
  cancelReason: string | null
  createdAt: string
  updatedAt: string
}

export type EffectiveScheduleState =
  | "ACTIVE"
  | "CHANGED"
  | "ON_LEAVE"
  | "STOPPED"
  | "UPCOMING_CHANGE"
  | "UPCOMING_LEAVE"
  | "UPCOMING_TERMINATION"

export type ActivityActorRole = "ADMIN" | "TUTOR" | "PARENT" | "SYSTEM"

export type ActivityAction =
  | "REQUEST_CREATED"
  | "REQUEST_COUNTER_OFFERED"
  | "REQUEST_ACCEPTED"
  | "REQUEST_REJECTED"
  | "REQUEST_CANCELLED"
  | "REQUEST_EXPIRED"
  | "REQUEST_ADMIN_APPROVED"
  | "REQUEST_ADMIN_REJECTED"
  | "REQUEST_REVOKED"
  | "ADJUSTMENT_CREATED"
  | "ADJUSTMENT_UPDATED"
  | "ADJUSTMENT_CANCELLED"
  | "TUTOR_OFFER_SUPERSEDED"
  | "TUTOR_OFFER_CANCELLED"
  | "STUDENT_CREATED"
  | "STUDENT_UPDATED"
  | "STUDENT_LEVEL_CHANGED"

export type ActivityLog = {
  id: string
  actor: {
    id: string
    name: string
    avatarUrl?: string | null
    role: "ADMIN" | "TUTOR" | "PARENT"
  } | null
  actorRole: ActivityActorRole
  action: ActivityAction | string
  entityType: string
  entityId: string
  requestId: string | null
  studentId: string | null
  scheduleSlotId: string | null
  summary: string
  note: string | null
  metadata: Record<string, unknown>
  createdAt: string
}

export type LessonRequestAvailableAction =
  "ACCEPT" | "REJECT" | "COUNTER_OFFER" | "CANCEL" | "APPROVE" | "REVOKE"

export type LessonRequestSummary = {
  id: string
  type: LessonRequestType
  status: LessonRequestStatus
  student: { id: string; name: string; avatarUrl?: string | null }
  assignmentId: string
  scheduleSlot: LessonRequestScheduleSlot
  tutor: { id: string; name: string; avatarUrl?: string | null }
  requester: LessonRequestParty
  lastProposedBy: LessonRequestParty
  reason: string | null
  changeMode: ScheduleChangeMode | null
  newDayOfWeek: number | null
  newStartTime: string | null
  newEndTime: string | null
  effectiveFrom: string | null
  effectiveTo: string | null
  leaveChangeAction: LeaveChangeAction | null
  targetRequestId: string | null
  resolutionNote: string | null
  resolvedBy: string | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}

export type LessonRequestDetail = LessonRequestSummary & {
  counterparty: LessonRequestParty | null
  warnings: LessonRequestWarning[]
  availableActions: LessonRequestAvailableAction[]
  adjustments: ScheduleSlotAdjustment[]
  timeline: ActivityLog[]
}

export type LessonRequestListResponse = {
  data: LessonRequestSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type LessonRequestSortKey =
  "createdAt" | "updatedAt" | "effectiveFrom" | "type" | "status"

export type LessonRequestListParams = {
  page?: number
  limit?: number
  sortBy?: LessonRequestSortKey
  sortOrder?: "asc" | "desc"
  status?: LessonRequestStatus
  type?: LessonRequestType
  studentId?: string
  scheduleSlotId?: string
  createdFrom?: string
  createdTo?: string
}

export type ActivityLogListResponse = {
  data: ActivityLog[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type ActivityListParams = {
  page?: number
  limit?: number
  requestId?: string
  studentId?: string
  scheduleSlotId?: string
  action?: ActivityAction
  entityType?: string
  dateFrom?: string
  dateTo?: string
}

export type CreateLessonRequestInput =
  | {
      type: "SCHEDULE_CHANGE"
      scheduleSlotId: string
      changeMode: ScheduleChangeMode
      newDayOfWeek: number
      newStartTime: string
      effectiveFrom: string
      effectiveTo?: string
      reason?: string
    }
  | {
      type: "LEAVE"
      scheduleSlotId: string
      startDate: string
      endDate: string
      reason?: string
    }
  | {
      type: "LEAVE_CHANGE"
      scheduleSlotId: string
      targetRequestId: string
      action: LeaveChangeAction
      newEndDate?: string
      reason?: string
    }
  | {
      type: "TERMINATION"
      scheduleSlotId: string
      effectiveDate: string
      reason?: string
    }

export type CounterOfferInput = {
  changeMode?: ScheduleChangeMode
  newDayOfWeek?: number
  newStartTime?: string
  effectiveFrom?: string
  effectiveTo?: string
  startDate?: string
  endDate?: string
  action?: LeaveChangeAction
  newEndDate?: string
  note?: string
}

export const lessonRequestTypeLabels: Record<LessonRequestType, string> = {
  SCHEDULE_CHANGE: "Perubahan Jadwal",
  LEAVE: "Cuti Les",
  LEAVE_CHANGE: "Perubahan Cuti",
  TERMINATION: "Berhenti Les / Mengajar",
}

export const lessonRequestStatusLabels: Record<LessonRequestStatus, string> = {
  PENDING_RESPONSE: "Menunggu Respons",
  PENDING_ADMIN: "Menunggu Admin",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
}

export const scheduleChangeModeLabels: Record<ScheduleChangeMode, string> = {
  TEMPORARY: "Sementara",
  PERMANENT: "Permanen",
}

export const leaveChangeActionLabels: Record<LeaveChangeAction, string> = {
  SHORTEN: "Perpendek Cuti",
  CANCEL: "Batalkan Cuti",
}

export const adjustmentKindLabels: Record<SlotAdjustmentKind, string> = {
  TEMPORARY_CHANGE: "Perubahan Sementara",
  PERMANENT_CHANGE: "Perubahan Permanen",
  LEAVE: "Cuti",
  TERMINATION: "Berhenti",
}

export const adjustmentStatusLabels: Record<SlotAdjustmentStatus, string> = {
  ACTIVE: "Aktif",
  CANCELLED: "Dibatalkan",
}

export const effectiveScheduleStateLabels: Record<
  EffectiveScheduleState,
  string
> = {
  ACTIVE: "Aktif",
  CHANGED: "Berubah",
  ON_LEAVE: "Cuti",
  STOPPED: "Berhenti",
  UPCOMING_CHANGE: "Akan Berubah",
  UPCOMING_LEAVE: "Akan Cuti",
  UPCOMING_TERMINATION: "Akan Berhenti",
}

export const activityActionLabels: Record<ActivityAction, string> = {
  REQUEST_CREATED: "Permohonan Diajukan",
  REQUEST_COUNTER_OFFERED: "Counter-offer",
  REQUEST_ACCEPTED: "Permohonan Disetujui",
  REQUEST_REJECTED: "Permohonan Ditolak",
  REQUEST_CANCELLED: "Permohonan Dibatalkan",
  REQUEST_EXPIRED: "Kedaluwarsa",
  REQUEST_ADMIN_APPROVED: "Disetujui Admin",
  REQUEST_ADMIN_REJECTED: "Ditolak Admin",
  REQUEST_REVOKED: "Dicabut Admin",
  ADJUSTMENT_CREATED: "Penyesuaian Dibuat",
  ADJUSTMENT_UPDATED: "Penyesuaian Diubah",
  ADJUSTMENT_CANCELLED: "Penyesuaian Dibatalkan",
  TUTOR_OFFER_SUPERSEDED: "Tawaran Tutor Digantikan",
  TUTOR_OFFER_CANCELLED: "Tawaran Tutor Dibatalkan",
  STUDENT_CREATED: "Data Siswa Dibuat",
  STUDENT_UPDATED: "Data Siswa Diperbarui",
  STUDENT_LEVEL_CHANGED: "Jenjang Siswa Diubah",
}

export const actorRoleLabels: Record<ActivityActorRole, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  PARENT: "Wali Murid",
  SYSTEM: "Sistem",
}

export function getUserRoleLabel(role: "ADMIN" | "TUTOR" | "PARENT") {
  return actorRoleLabels[role]
}

export function getLessonRequestTypeLabel(
  type: LessonRequestType,
  role?: "ADMIN" | "TUTOR" | "PARENT"
) {
  if (type === "TERMINATION" && role) {
    return role === "TUTOR" ? "Berhenti Mengajar" : "Berhenti Les"
  }
  return lessonRequestTypeLabels[type]
}

export type RequestTerms = {
  changeMode: ScheduleChangeMode | null
  newDayOfWeek: number | null
  newStartTime: string | null
  newEndTime: string | null
  effectiveFrom: string | null
  effectiveTo: string | null
  leaveChangeAction: LeaveChangeAction | null
  targetRequestId: string | null
}

type SchedulePattern = {
  dayOfWeek: number
  startTime: string
  endTime: string
}

function formatDateRange(from: string | null, to: string | null) {
  if (!from) {
    return "-"
  }
  if (!to) {
    return `sejak ${formatDateOnly(from)}`
  }
  return `${formatDateOnly(from)} – ${formatDateOnly(to)}`
}

export function formatRequestTermsSummary(
  type: LessonRequestType,
  terms: RequestTerms,
  baseSlot?: SchedulePattern
) {
  switch (type) {
    case "SCHEDULE_CHANGE": {
      const mode = terms.changeMode
        ? scheduleChangeModeLabels[terms.changeMode]
        : ""
      const day =
        terms.newDayOfWeek !== null
          ? (dayOfWeekLabels[terms.newDayOfWeek] ?? "-")
          : "-"
      const time = terms.newStartTime
        ? `${terms.newStartTime}${terms.newEndTime ? `–${terms.newEndTime}` : ""}`
        : "-"
      const target = `${day} ${time}`
      const base = baseSlot
        ? `${dayOfWeekLabels[baseSlot.dayOfWeek] ?? "-"} ${baseSlot.startTime}`
        : null
      const pattern = base ? `${base} → ${target}` : target
      const range =
        terms.changeMode === "PERMANENT"
          ? `mulai ${terms.effectiveFrom ? formatDateOnly(terms.effectiveFrom) : "-"}`
          : formatDateRange(terms.effectiveFrom, terms.effectiveTo)
      return `${pattern} · ${mode} · ${range}`
    }
    case "LEAVE":
      return `Cuti ${formatDateRange(terms.effectiveFrom, terms.effectiveTo)}`
    case "LEAVE_CHANGE": {
      if (terms.leaveChangeAction === "SHORTEN") {
        return `Perpendek cuti s/d ${terms.effectiveTo ? formatDateOnly(terms.effectiveTo) : "-"}`
      }
      return "Batalkan cuti"
    }
    case "TERMINATION":
      return `Berhenti efektif ${terms.effectiveFrom ? formatDateOnly(terms.effectiveFrom) : "-"}`
  }
}

export function formatRequestSummary(request: LessonRequestSummary) {
  return formatRequestTermsSummary(
    request.type,
    {
      changeMode: request.changeMode,
      newDayOfWeek: request.newDayOfWeek,
      newStartTime: request.newStartTime,
      newEndTime: request.newEndTime,
      effectiveFrom: request.effectiveFrom,
      effectiveTo: request.effectiveTo,
      leaveChangeAction: request.leaveChangeAction,
      targetRequestId: request.targetRequestId,
    },
    request.scheduleSlot
  )
}

export function getLeaveChangeBounds(leave: {
  effectiveFrom: string | null
  effectiveTo: string | null
}) {
  const today = todayUtcDateOnly()
  if (!leave.effectiveFrom || !leave.effectiveTo) {
    return {
      canChange: false,
      canShorten: false,
      canCancel: false,
      minEndDate: today,
      maxEndDate: today,
    }
  }
  const notStarted = today < leave.effectiveFrom
  const minEndDate = notStarted ? leave.effectiveFrom : today
  const maxEndDate = addDaysDateOnly(leave.effectiveTo, -1)
  const canCancel = today <= leave.effectiveTo
  const canShorten = canCancel && minEndDate <= maxEndDate
  return {
    canChange: canCancel,
    canShorten,
    canCancel,
    minEndDate,
    maxEndDate,
  }
}

export function isBlockedEffectiveState(state: EffectiveScheduleState) {
  return state === "ON_LEAVE" || state === "STOPPED"
}

export function isPendingRequestStatus(status: LessonRequestStatus) {
  return status === "PENDING_RESPONSE" || status === "PENDING_ADMIN"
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

export function listLessonRequests(params: LessonRequestListParams = {}) {
  return apiFetch<LessonRequestListResponse>(
    `/lesson-requests${toQuery({
      page: params.page,
      limit: params.limit,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      status: params.status,
      type: params.type,
      studentId: params.studentId,
      scheduleSlotId: params.scheduleSlotId,
      createdFrom: params.createdFrom,
      createdTo: params.createdTo,
    })}`
  )
}

export function getLessonRequest(id: string) {
  return apiFetch<LessonRequestDetail>(`/lesson-requests/${id}`)
}

export function createLessonRequest(input: CreateLessonRequestInput) {
  return apiFetch<LessonRequestDetail>("/lesson-requests", {
    method: "POST",
    body: input,
  })
}

function postAction(
  id: string,
  action: "accept" | "reject" | "cancel" | "approve" | "revoke",
  body: Record<string, unknown>
) {
  return apiFetch<LessonRequestDetail>(`/lesson-requests/${id}/${action}`, {
    method: "POST",
    body,
  })
}

export function acceptLessonRequest(id: string, note?: string) {
  return postAction(id, "accept", note ? { note } : {})
}

export function rejectLessonRequest(id: string, note: string) {
  return postAction(id, "reject", { note })
}

export function cancelLessonRequest(id: string, note?: string) {
  return postAction(id, "cancel", note ? { note } : {})
}

export function approveLessonRequest(id: string, note?: string) {
  return postAction(id, "approve", note ? { note } : {})
}

export function revokeLessonRequest(id: string, note: string) {
  return postAction(id, "revoke", { note })
}

export function counterOfferLessonRequest(
  id: string,
  input: CounterOfferInput
) {
  return apiFetch<LessonRequestDetail>(`/lesson-requests/${id}/counter-offer`, {
    method: "POST",
    body: input,
  })
}

export function listActivities(params: ActivityListParams = {}) {
  return apiFetch<ActivityLogListResponse>(
    `/activities${toQuery({
      page: params.page,
      limit: params.limit,
      requestId: params.requestId,
      studentId: params.studentId,
      scheduleSlotId: params.scheduleSlotId,
      action: params.action,
      entityType: params.entityType,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
    })}`
  )
}

export function lessonRequestsQuery(params: LessonRequestListParams = {}) {
  return queryOptions({
    queryKey: ["lesson-requests", params],
    queryFn: offlineAwareQueryFn(() => listLessonRequests(params)),
  })
}

export function lessonRequestQuery(id: string) {
  return queryOptions({
    queryKey: ["lesson-requests", "detail", id],
    queryFn: offlineAwareQueryFn(() => getLessonRequest(id)),
  })
}

export function activitiesQuery(params: ActivityListParams = {}) {
  return queryOptions({
    queryKey: ["activities", params],
    queryFn: offlineAwareQueryFn(() => listActivities(params)),
  })
}

export function syncLessonRequestCaches(
  queryClient: QueryClient,
  detail: LessonRequestDetail
) {
  queryClient.setQueryData(lessonRequestQuery(detail.id).queryKey, detail)
  void queryClient.invalidateQueries({ queryKey: ["lesson-requests"] })
  void queryClient.invalidateQueries({ queryKey: ["schedules"] })
  void queryClient.invalidateQueries({ queryKey: ["sessions"] })
  void queryClient.invalidateQueries({ queryKey: ["offers"] })
  void queryClient.invalidateQueries({ queryKey: ["activities"] })
}
