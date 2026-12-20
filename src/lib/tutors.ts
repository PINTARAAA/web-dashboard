import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"
import type { UserStatus } from "@/lib/api"

export type TutorSortKey =
  "name" | "email" | "phone" | "status" | "createdAt" | "updatedAt"

export type TutorSubject = {
  subjectId: string
  subjectCode: string
  subjectName: string
  levelId: string
  levelCode: string
  levelName: string
}

export type TutorAvailabilitySlot = {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string
}

export type TutorProfileDetail = {
  userId: string
  name: string
  avatarUrl?: string | null
  email: string | null
  phone: string | null
  status: UserStatus
  bio: string | null
  lastEducation: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  subjects: TutorSubject[]
  availability: TutorAvailabilitySlot[]
  createdAt: string
  updatedAt: string
}

export type TutorSummary = {
  userId: string
  name: string
  avatarUrl?: string | null
  email: string | null
  phone: string | null
  status: UserStatus
  bio: string | null
  lastEducation: string | null
  subjectCount: number
  availabilityCount: number
  hasLocation: boolean
  createdAt: string
  updatedAt: string
}

export type TutorListResponse = {
  data: TutorSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type TutorListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: TutorSortKey
  sortOrder?: "asc" | "desc"
  subjectId?: string
  levelId?: string
  status?: UserStatus
}

export type UpdateTutorProfileInput = {
  bio?: string | null
  lastEducation?: string | null
  address?: string | null
  latitude?: number | null
  longitude?: number | null
}

export type TutorSubjectInput = {
  subjectId: string
  levelId: string
}

export type TutorAvailabilityInput = {
  dayOfWeek: number
  startTime: string
  endTime: string
}

export const tutorStatusLabels: Record<UserStatus, string> = {
  ACTIVE: "Aktif",
  SUSPENDED: "Ditangguhkan",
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

export function listTutors(params: TutorListParams = {}) {
  return apiFetch<TutorListResponse>(
    `/tutors${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      subjectId: params.subjectId,
      levelId: params.levelId,
      status: params.status,
    })}`
  )
}

export function getTutor(userId: string) {
  return apiFetch<TutorProfileDetail>(`/tutors/${userId}`)
}

export function getMyTutorProfile() {
  return apiFetch<TutorProfileDetail>("/tutors/me")
}

export function updateTutorProfile(
  userId: string,
  input: UpdateTutorProfileInput
) {
  return apiFetch<TutorProfileDetail>(`/tutors/${userId}`, {
    method: "PATCH",
    body: input,
  })
}

export function updateMyTutorProfile(input: UpdateTutorProfileInput) {
  return apiFetch<TutorProfileDetail>("/tutors/me", {
    method: "PATCH",
    body: input,
  })
}

export function replaceTutorSubjects(
  userId: string,
  subjects: TutorSubjectInput[]
) {
  return apiFetch<TutorSubject[]>(`/tutors/${userId}/subjects`, {
    method: "PUT",
    body: { subjects },
  })
}

export function replaceMyTutorSubjects(subjects: TutorSubjectInput[]) {
  return apiFetch<TutorSubject[]>("/tutors/me/subjects", {
    method: "PUT",
    body: { subjects },
  })
}

export function replaceTutorAvailability(
  userId: string,
  slots: TutorAvailabilityInput[]
) {
  return apiFetch<TutorAvailabilitySlot[]>(`/tutors/${userId}/availability`, {
    method: "PUT",
    body: { slots },
  })
}

export function replaceMyTutorAvailability(slots: TutorAvailabilityInput[]) {
  return apiFetch<TutorAvailabilitySlot[]>("/tutors/me/availability", {
    method: "PUT",
    body: { slots },
  })
}

export function tutorsQuery(params: TutorListParams) {
  return queryOptions({
    queryKey: ["tutors", "list", params],
    queryFn: offlineAwareQueryFn(() => listTutors(params)),
  })
}

export function tutorQuery(userId: string) {
  return queryOptions({
    queryKey: ["tutors", "detail", userId],
    queryFn: offlineAwareQueryFn(() => getTutor(userId)),
  })
}

export const myTutorProfileQuery = queryOptions({
  queryKey: ["tutors", "me"],
  queryFn: offlineAwareQueryFn(getMyTutorProfile),
})
