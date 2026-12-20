import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"
import type {
  EffectiveScheduleState,
  ScheduleSlotAdjustment,
} from "@/lib/lesson-requests"

export type ScheduleSubject = {
  id: string
  name: string
}

export type ScheduleSlotItem = {
  id: string
  scheduleId: string
  assignmentId: string
  registrationId: string
  registrationSlotId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  subjects: ScheduleSubject[]
  student: {
    id: string
    name: string
    avatarUrl?: string | null
    address: string
    gradeName: string
    levelName: string
  }
  tutor: {
    id: string
    name: string
    avatarUrl?: string | null
  }
  isActive: boolean
  adjustments: ScheduleSlotAdjustment[]
  effectiveState: EffectiveScheduleState
}

export type ScheduleSessionStats = {
  totalSessions: number
  scheduled: number
  pendingVerification: number
  completed: number
  absent: number
  cancelled: number
}

export type ScheduleDetail = ScheduleSlotItem & {
  parent: {
    id: string
    name: string
    avatarUrl?: string | null
    email: string | null
    phone: string | null
  }
  location: {
    address: string
    latitude: number
    longitude: number
  }
  stats: ScheduleSessionStats
  createdAt: string
  updatedAt: string
}

export type ScheduleListResponse = {
  data: ScheduleSlotItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type ScheduleListParams = {
  page?: number
  limit?: number
  search?: string
  dayOfWeek?: number
  studentId?: string
  tutorId?: string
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

export function listSchedules(params: ScheduleListParams = {}) {
  return apiFetch<ScheduleListResponse>(
    `/schedules${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      dayOfWeek: params.dayOfWeek,
      studentId: params.studentId,
      tutorId: params.tutorId,
    })}`
  )
}

export function schedulesQuery(params: ScheduleListParams = {}) {
  return queryOptions({
    queryKey: ["schedules", params],
    queryFn: offlineAwareQueryFn(() => listSchedules(params)),
  })
}

export function getScheduleSlot(id: string) {
  return apiFetch<ScheduleDetail>(`/schedules/${id}`)
}

export function scheduleSlotQuery(id: string) {
  return queryOptions({
    queryKey: ["schedules", "detail", id],
    queryFn: offlineAwareQueryFn(() => getScheduleSlot(id)),
  })
}

export type EffectiveSchedulePattern =
  | {
      blocked: false
      dayOfWeek: number
      startTime: string
      endTime: string
      adjustment: ScheduleSlotAdjustment | null
    }
  | {
      blocked: true
      reason: "LEAVE" | "TERMINATION"
      adjustment: ScheduleSlotAdjustment
    }

export function resolveSlotSchedule(
  slot: Pick<
    ScheduleSlotItem,
    "dayOfWeek" | "startTime" | "endTime" | "adjustments"
  >,
  date: string
): EffectiveSchedulePattern {
  const adjustment = slot.adjustments.find(
    (item) =>
      item.status === "ACTIVE" &&
      item.effectiveFrom <= date &&
      (item.effectiveTo === null || date <= item.effectiveTo)
  )

  if (!adjustment) {
    return {
      blocked: false,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      adjustment: null,
    }
  }

  if (adjustment.kind === "LEAVE" || adjustment.kind === "TERMINATION") {
    return {
      blocked: true,
      reason: adjustment.kind,
      adjustment,
    }
  }

  return {
    blocked: false,
    dayOfWeek: adjustment.newDayOfWeek ?? slot.dayOfWeek,
    startTime: adjustment.newStartTime ?? slot.startTime,
    endTime: adjustment.newEndTime ?? slot.endTime,
    adjustment,
  }
}

export function findAdjustmentForDate(
  slot: Pick<ScheduleSlotItem, "adjustments">,
  date: string
) {
  return slot.adjustments.find(
    (item) =>
      item.status === "ACTIVE" &&
      item.effectiveFrom <= date &&
      (item.effectiveTo === null || date <= item.effectiveTo)
  )
}
