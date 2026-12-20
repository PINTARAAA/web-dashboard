import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type OfferStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED"

export type CandidateMatchedSubject = {
  subjectId: string
  name: string
}

export type CandidateAvailabilitySlot = {
  dayOfWeek: number
  startTime: string
  endTime: string
}

export type Candidate = {
  tutorId: string
  name: string
  avatarUrl?: string | null
  distanceKm: number | null
  matchedSubjects: CandidateMatchedSubject[]
  isAvailableForSlot: boolean
  availability: CandidateAvailabilitySlot[]
}

export type CandidateListResponse = {
  data: Candidate[]
}

export type CandidateListParams = {
  maxDistanceKm?: number
  limit?: number
}

export type OfferSummary = {
  id: string
  registrationId: string
  registrationSlotId: string
  tutorId: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorName: string
  tutorAvatarUrl?: string | null
  assignmentId: string | null
  scheduleSlotId: string | null
  status: OfferStatus
  respondedAt: string | null
  supersededAt: string | null
  createdAt: string
  updatedAt: string
}

export type TutorOfferDetail = OfferSummary & {
  student: {
    id: string
    name: string
    avatarUrl?: string | null
    gradeName: string
    levelName: string
  }
  parent: {
    id: string
    name: string
    avatarUrl?: string | null
    email: string | null
    phone: string | null
  }
  scheduleSlot: {
    id: string
    dayOfWeek: number
    startTime: string
    endTime: string
    subjects: Array<{ id: string; name: string }>
  }
  location: {
    address: string
    latitude: number
    longitude: number
  }
}

export type OfferListResponse = {
  data: OfferSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type OfferListParams = {
  page?: number
  limit?: number
  search?: string
  status?: OfferStatus
  registrationId?: string
  registrationSlotId?: string
}

export const offerStatusLabels: Record<OfferStatus, string> = {
  PENDING: "Menunggu",
  ACCEPTED: "Diterima",
  REJECTED: "Ditolak",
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

export function listCandidates(
  registrationId: string,
  slotId: string,
  params: CandidateListParams = {}
) {
  return apiFetch<CandidateListResponse>(
    `/registrations/${registrationId}/schedule-slots/${slotId}/candidates${toQuery(
      {
        maxDistanceKm: params.maxDistanceKm,
        limit: params.limit,
      }
    )}`
  )
}

export function createOffer(
  registrationId: string,
  slotId: string,
  tutorId: string
) {
  return apiFetch<TutorOfferDetail>(
    `/registrations/${registrationId}/schedule-slots/${slotId}/offers`,
    {
      method: "POST",
      body: { tutorId },
    }
  )
}

export function listOffers(params: OfferListParams = {}) {
  return apiFetch<OfferListResponse>(
    `/offers${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      status: params.status,
      registrationId: params.registrationId,
      registrationSlotId: params.registrationSlotId,
    })}`
  )
}

export function getOffer(id: string) {
  return apiFetch<TutorOfferDetail>(`/offers/${id}`)
}

export function acceptOffer(id: string) {
  return apiFetch<TutorOfferDetail>(`/offers/${id}/accept`, {
    method: "POST",
  })
}

export function rejectOffer(id: string) {
  return apiFetch<TutorOfferDetail>(`/offers/${id}/reject`, {
    method: "POST",
  })
}

export function candidatesQuery(
  registrationId: string,
  slotId: string,
  params: CandidateListParams = {}
) {
  return queryOptions({
    queryKey: ["matching", registrationId, slotId, params],
    queryFn: offlineAwareQueryFn(() =>
      listCandidates(registrationId, slotId, params)
    ),
  })
}

export function offersQuery(params: OfferListParams = {}) {
  return queryOptions({
    queryKey: ["offers", params],
    queryFn: offlineAwareQueryFn(() => listOffers(params)),
  })
}

export function offerQuery(id: string) {
  return queryOptions({
    queryKey: ["offers", "detail", id],
    queryFn: offlineAwareQueryFn(() => getOffer(id)),
  })
}
