import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type DashboardRole = "ADMIN" | "TUTOR" | "PARENT"

export type DashboardSessionStatus =
  "SCHEDULED" | "PENDING_VERIFICATION" | "COMPLETED" | "ABSENT" | "CANCELLED"

export type DashboardRequestType =
  "SCHEDULE_CHANGE" | "LEAVE" | "LEAVE_CHANGE" | "TERMINATION"

export type DashboardRegistrationTask = {
  id: string
  studentName: string
  studentAvatarUrl?: string | null
  parentName: string
  parentAvatarUrl?: string | null
  gradeName: string
  submittedAt: string
  unofferedSlotCount: number
}

export type DashboardOfferTask = {
  id: string
  registrationId: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorName: string
  tutorAvatarUrl?: string | null
  dayOfWeek: number
  startTime: string
  endTime: string
  createdAt: string
}

export type DashboardRequestTask = {
  id: string
  type: DashboardRequestType
  studentName: string
  studentAvatarUrl?: string | null
  tutorName: string
  tutorAvatarUrl?: string | null
  dayOfWeek: number
  startTime: string
  endTime: string
  effectiveFrom: string | null
  createdAt: string
}

export type DashboardUnrecordedSessionTask = {
  scheduleSlotId: string
  sessionDate: string
  startTime: string
  endTime: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorName: string
  tutorAvatarUrl?: string | null
  subjectNames: string[]
}

export type DashboardSessionTask = {
  id: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorName: string
  tutorAvatarUrl?: string | null
  sessionDate: string
  startTime: string
  endTime: string | null
  status: DashboardSessionStatus
}

export type DashboardInvoiceTask = {
  id: string
  invoiceNumber: string
  parentName: string
  parentAvatarUrl?: string | null
  period: string
  total: number
  dueDate: string
}

export type DashboardPayoutTask = {
  id: string
  tutorName: string
  tutorAvatarUrl?: string | null
  period: string
  total: number
  issuedAt: string
}

export type DashboardTodaySession = {
  scheduleSlotId: string
  sessionId: string | null
  sessionStatus: DashboardSessionStatus | null
  sessionDate: string
  startTime: string
  endTime: string
  studentName: string
  studentAvatarUrl?: string | null
  tutorName: string
  tutorAvatarUrl?: string | null
  subjectNames: string[]
}

export type DashboardSummary = {
  generatedAt: string
  role: DashboardRole
  today: string
  week: { start: string; end: string }
  stats: {
    registrationsPendingVerification?: number
    registrationsNeedingOffer?: number
    pendingOffers?: number
    pendingAdminRequests?: number
    pendingResponseRequests?: number
    todaySessionCount: number
    unrecordedSessionCount: number
    pendingAttendanceVerification?: number
    unpaidInvoices?: {
      count: number
      total: number
      overdueCount: number
    }
    unpaidPayouts?: {
      count: number
      total: number
    }
  }
  urgent: {
    registrationsPendingVerification: DashboardRegistrationTask[]
    registrationsNeedingOffer: DashboardRegistrationTask[]
    pendingOffers: DashboardOfferTask[]
    pendingAdminRequests: DashboardRequestTask[]
    pendingResponseRequests: DashboardRequestTask[]
    unrecordedSessions: DashboardUnrecordedSessionTask[]
    pendingVerificationSessions: DashboardSessionTask[]
    unpaidInvoices: DashboardInvoiceTask[]
    unpaidPayouts: DashboardPayoutTask[]
  }
  todaySessions: DashboardTodaySession[]
}

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>("/dashboard/summary")
}

export const dashboardSummaryQuery = queryOptions({
  queryKey: ["dashboard", "summary"],
  queryFn: offlineAwareQueryFn(fetchDashboardSummary),
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  refetchInterval: false,
  retry: false,
})

export type DashboardQueueCategory =
  "all" | "registrations" | "offers" | "attendance" | "requests" | "finance"

export type DashboardFilter = DashboardQueueCategory | "schedule"
