import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type AssignmentSubject = {
  id: string
  name: string
}

export type AssignmentSummary = {
  id: string
  registrationId: string
  studentId: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorId: string
  tutorName: string
  tutorAvatarUrl?: string | null
  gradeName: string
  levelName: string
  subjects: AssignmentSubject[]
  assignedAt: string
  createdAt: string
  updatedAt: string
}

export type AssignmentListResponse = {
  data: AssignmentSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type AssignmentListParams = {
  page?: number
  assignmentId?: string
  limit?: number
  registrationId?: string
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

export function listAssignments(params: AssignmentListParams = {}) {
  return apiFetch<AssignmentListResponse>(
    `/assignments${toQuery({
      page: params.page,
      limit: params.limit,
      assignmentId: params.assignmentId,
      registrationId: params.registrationId,
      studentId: params.studentId,
      tutorId: params.tutorId,
    })}`
  )
}

export function assignmentsQuery(params: AssignmentListParams = {}) {
  return queryOptions({
    queryKey: ["assignments", params],
    queryFn: offlineAwareQueryFn(() => listAssignments(params)),
  })
}
