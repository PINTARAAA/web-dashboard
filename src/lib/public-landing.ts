import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type PublicContact = {
  address: string
  instagramLabel: string
  instagramUrl: string
  whatsappLabel: string
  whatsappUrl: string
}

export type PublicLandingBrand = {
  name: string
  contact: PublicContact
}

export type PublicLandingStats = {
  students: number
  tutors: number
  rating: number | null
  ratingCount: number
}

export type PublicLandingService = {
  levelCode: string
  levelName: string
  description: string | null
  thumbnailUrl: string | null
  pricePerSession: number
  sessionDurationMinutes: number
}

export type PublicTutor = {
  id: string
  name: string
  lastEducation: string | null
  avatarUrl: string | null
}

export type PublicLanding = {
  brand: PublicLandingBrand
  stats: PublicLandingStats
  services: PublicLandingService[]
  tutors: PublicTutor[]
  generatedAt: string
}

export const publicLandingQuery = queryOptions({
  queryKey: ["public", "landing"],
  queryFn: offlineAwareQueryFn(() =>
    apiFetch<PublicLanding>("/public/landing", {
      auth: false,
      skipRefresh: true,
    })
  ),
  staleTime: 5 * 60_000,
  retry: 1,
  refetchOnWindowFocus: false,
})
