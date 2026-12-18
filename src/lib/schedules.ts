import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"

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
    address: string
    gradeName: string
    levelName: string
  }
  tutor: {
    id: string
    name: string
  }
  isActive: boolean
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
    queryFn: () => listSchedules(params),
  })
}

export function getScheduleSlot(id: string) {
  return apiFetch<ScheduleDetail>(`/schedules/${id}`)
}

export function scheduleSlotQuery(id: string) {
  return queryOptions({
    queryKey: ["schedules", "detail", id],
    queryFn: () => getScheduleSlot(id),
  })
}
