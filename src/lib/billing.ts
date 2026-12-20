import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type InvoiceStatus = "ISSUED" | "PAID"
export type InvoicePaymentMethod = "CASH" | "PAYMENT_GATEWAY"
export type PaymentProvider = "MIDTRANS"
export type PaymentTransactionStatus =
  | "PENDING"
  | "PENDING_REVIEW"
  | "SETTLED"
  | "EXPIRED"
  | "CANCELLED"
  | "DENIED"
  | "FAILED"
  | "REFUNDED"
export type TutorPayoutStatus = "ISSUED" | "PAID"

export type InvoiceListItem = {
  id: string
  invoiceNumber: string
  period: string
  periodStart: string
  periodEnd: string
  parentId: string
  parentName: string
  parentAvatarUrl?: string | null
  sessionCount: number
  total: number
  status: InvoiceStatus
  dueDate: string
  issuedAt: string
  paidAt: string | null
  paymentMethod: InvoicePaymentMethod | null
  paymentProvider: PaymentProvider | null
  paidBy: string | null
}

export type InvoiceListResponse = {
  data: InvoiceListItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type BillingPeriodParams = {
  page?: number
  limit?: number
}

export type InvoicePeriodSummary = {
  period: string
  periodStart: string
  periodEnd: string
  invoiceCount: number
  paidCount: number
  unpaidCount: number
  totalAmount: number
  paidAmount: number
  unpaidAmount: number
}

export type InvoicePeriodListResponse = {
  data: InvoicePeriodSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type InvoiceSortKey =
  "issuedAt" | "period" | "total" | "status" | "dueDate" | "invoiceNumber"

export type InvoiceListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: InvoiceSortKey
  sortOrder?: "asc" | "desc"
  period?: string
  status?: InvoiceStatus
}

export type InvoiceItem = {
  id: string
  sessionId: string
  sessionDate: string
  subjectNames: string[]
  durationMinutes: number
  amount: number
}

export type InvoiceStudentGroup = {
  studentId: string
  studentName: string
  studentAvatarUrl?: string | null
  sessionCount: number
  total: number
  items: InvoiceItem[]
}

export type InvoicePayment = {
  id: string
  provider: PaymentProvider
  orderId: string
  status: PaymentTransactionStatus
  amount: number
  paymentType: string | null
  transactionId: string | null
  redirectUrl: string | null
  expiresAt: string | null
  settledAt: string | null
  createdAt: string
}

export type InvoicePaymentInit = {
  paymentId: string
  orderId: string
  token: string
  redirectUrl: string
}

export type InvoiceDetail = InvoiceListItem & {
  payment: InvoicePayment | null
  students: InvoiceStudentGroup[]
}

export type BillingPreviewSession = {
  sessionId: string
  sessionDate: string
  subjectNames: string[]
  durationMinutes: number
  amount: number
  isOutsidePeriod: boolean
}

export type BillingPreviewStudent = {
  studentId: string
  studentName: string
  studentAvatarUrl?: string | null
  sessionCount: number
  totalAmount: number
  sessions: BillingPreviewSession[]
}

export type BillingPreviewParent = {
  parentId: string
  parentName: string
  parentAvatarUrl?: string | null
  sessionCount: number
  totalAmount: number
  students: BillingPreviewStudent[]
}

export type BillingPreviewResponse = {
  period: string
  periodStart: string
  periodEnd: string
  totalSessions: number
  totalAmount: number
  parents: BillingPreviewParent[]
}

export type BillingSummary = {
  period: string
  periodStart: string
  periodEnd: string
  totalSessions: number
  parentCount: number
  totalAmount: number
  scheduledSessions: number
  pendingVerificationSessions: number
}

export type BillingRunResponse = {
  id: string
  period: string
  periodStart: string
  periodEnd: string
  generatedBy: string
  generatedAt: string
  dueDate: string
  sessionCount: number
  invoiceCount: number
  totalBilled: number
}

export type CreateBillingRunInput = {
  period: string
  dueDate?: string
}

export type TutorPayoutListItem = {
  id: string
  period: string
  periodStart: string
  periodEnd: string
  tutorId: string
  tutorName: string
  tutorAvatarUrl?: string | null
  sessionCount: number
  total: number
  status: TutorPayoutStatus
  issuedAt: string
  paidAt: string | null
}

export type TutorPayoutListResponse = {
  data: TutorPayoutListItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type TutorPayoutPeriodSummary = {
  period: string
  periodStart: string
  periodEnd: string
  payoutCount: number
  paidCount: number
  unpaidCount: number
  totalAmount: number
  paidAmount: number
  unpaidAmount: number
}

export type TutorPayoutPeriodListResponse = {
  data: TutorPayoutPeriodSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type TutorPayoutSortKey = "issuedAt" | "period" | "total" | "status"

export type TutorPayoutListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: TutorPayoutSortKey
  sortOrder?: "asc" | "desc"
  period?: string
  status?: TutorPayoutStatus
}

export type TutorPayoutItem = {
  id: string
  sessionId: string
  sessionDate: string
  studentName: string
  amount: number
}

export type TutorPayoutDetail = TutorPayoutListItem & {
  items: TutorPayoutItem[]
}

export type PayoutPreviewSession = {
  sessionId: string
  sessionDate: string
  studentName: string
  studentAvatarUrl?: string | null
  amount: number
  isOutsidePeriod: boolean
}

export type PayoutPreviewTutor = {
  tutorId: string
  tutorName: string
  tutorAvatarUrl?: string | null
  sessionCount: number
  totalAmount: number
  sessions: PayoutPreviewSession[]
}

export type PayoutPreviewResponse = {
  period: string
  periodStart: string
  periodEnd: string
  totalSessions: number
  totalAmount: number
  tutors: PayoutPreviewTutor[]
}

export type PayoutSummary = {
  period: string
  periodStart: string
  periodEnd: string
  totalSessions: number
  tutorCount: number
  totalAmount: number
  paidInvoiceCount: number
  unpaidInvoiceCount: number
}

export type PayoutRunResponse = {
  id: string
  period: string
  periodStart: string
  periodEnd: string
  generatedBy: string
  generatedAt: string
  sessionCount: number
  payoutCount: number
  totalPayout: number
}

export type CreatePayoutRunInput = {
  period: string
}

export const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  ISSUED: "Belum Lunas",
  PAID: "Lunas",
}

export const invoicePaymentMethodLabels: Record<InvoicePaymentMethod, string> =
  {
    CASH: "Tunai",
    PAYMENT_GATEWAY: "Payment Gateway",
  }

export const paymentTransactionStatusLabels: Record<
  PaymentTransactionStatus,
  string
> = {
  PENDING: "Menunggu Pembayaran",
  PENDING_REVIEW: "Menunggu Peninjauan",
  SETTLED: "Lunas",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
  DENIED: "Ditolak",
  FAILED: "Gagal",
  REFUNDED: "Dikembalikan",
}

export function isActivePaymentStatus(status: PaymentTransactionStatus) {
  return status === "PENDING" || status === "PENDING_REVIEW"
}

export const tutorPayoutStatusLabels: Record<TutorPayoutStatus, string> = {
  ISSUED: "Belum Dibayar",
  PAID: "Sudah Dibayar",
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
})

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

const periodFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

export function formatDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export function formatShortDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : shortDateFormatter.format(date)
}

export function formatPeriodLabel(period: string) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period)
  if (!match) {
    return period
  }
  return periodFormatter.format(
    new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
  )
}

export function currentPeriod(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0")
  return `${now.getFullYear()}-${month}`
}

export function previousPeriod(now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  return currentPeriod(date)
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

export function listInvoices(params: InvoiceListParams = {}) {
  return apiFetch<InvoiceListResponse>(
    `/invoices${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      period: params.period,
      status: params.status,
    })}`
  )
}

export function listMyInvoices(params: InvoiceListParams = {}) {
  return apiFetch<InvoiceListResponse>(
    `/invoices/my${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      period: params.period,
      status: params.status,
    })}`
  )
}

export function listInvoicePeriods(params: BillingPeriodParams = {}) {
  return apiFetch<InvoicePeriodListResponse>(
    `/invoices/periods${toQuery({ page: params.page, limit: params.limit })}`
  )
}

export function listMyInvoicePeriods(params: BillingPeriodParams = {}) {
  return apiFetch<InvoicePeriodListResponse>(
    `/invoices/my/periods${toQuery({ page: params.page, limit: params.limit })}`
  )
}

export function getInvoice(id: string) {
  return apiFetch<InvoiceDetail>(`/invoices/${id}`)
}

export function getMyInvoice(id: string) {
  return apiFetch<InvoiceDetail>(`/invoices/my/${id}`)
}

export function createInvoicePayment(id: string) {
  return apiFetch<InvoicePaymentInit>(`/invoices/my/${id}/payment`, {
    method: "POST",
  })
}

export function syncMyInvoicePayment(id: string, orderId?: string) {
  return apiFetch<InvoiceDetail>(`/invoices/my/${id}/payment/sync`, {
    method: "POST",
    body: orderId ? { orderId } : {},
  })
}

export function syncInvoicePayment(id: string, orderId?: string) {
  return apiFetch<InvoiceDetail>(`/invoices/${id}/payment/sync`, {
    method: "POST",
    body: orderId ? { orderId } : {},
  })
}

export function payInvoice(id: string) {
  return apiFetch<InvoiceDetail>(`/invoices/${id}/pay`, {
    method: "POST",
  })
}

export function getBillingPreview(period: string) {
  return apiFetch<BillingPreviewResponse>(
    `/billing/preview${toQuery({ period })}`
  )
}

export function getBillingSummary(period: string) {
  return apiFetch<BillingSummary>(`/billing/summary${toQuery({ period })}`)
}

export function createBillingRun(input: CreateBillingRunInput) {
  return apiFetch<BillingRunResponse>("/billing/runs", {
    method: "POST",
    body: input,
  })
}

export function listTutorPayouts(params: TutorPayoutListParams = {}) {
  return apiFetch<TutorPayoutListResponse>(
    `/tutor-payouts${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      period: params.period,
      status: params.status,
    })}`
  )
}

export function listMyTutorPayouts(params: TutorPayoutListParams = {}) {
  return apiFetch<TutorPayoutListResponse>(
    `/tutor-payouts/my${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      period: params.period,
      status: params.status,
    })}`
  )
}

export function listTutorPayoutPeriods(params: BillingPeriodParams = {}) {
  return apiFetch<TutorPayoutPeriodListResponse>(
    `/tutor-payouts/periods${toQuery({ page: params.page, limit: params.limit })}`
  )
}

export function listMyTutorPayoutPeriods(params: BillingPeriodParams = {}) {
  return apiFetch<TutorPayoutPeriodListResponse>(
    `/tutor-payouts/my/periods${toQuery({ page: params.page, limit: params.limit })}`
  )
}

export function getTutorPayout(id: string) {
  return apiFetch<TutorPayoutDetail>(`/tutor-payouts/${id}`)
}

export function getMyTutorPayout(id: string) {
  return apiFetch<TutorPayoutDetail>(`/tutor-payouts/my/${id}`)
}

export function payTutorPayout(id: string) {
  return apiFetch<TutorPayoutDetail>(`/tutor-payouts/${id}/pay`, {
    method: "POST",
  })
}

export function getPayoutPreview(period: string) {
  return apiFetch<PayoutPreviewResponse>(
    `/payout-runs/preview${toQuery({ period })}`
  )
}

export function getPayoutSummary(period: string) {
  return apiFetch<PayoutSummary>(`/payout-runs/summary${toQuery({ period })}`)
}

export function createPayoutRun(input: CreatePayoutRunInput) {
  return apiFetch<PayoutRunResponse>("/payout-runs", {
    method: "POST",
    body: input,
  })
}

export function invoicesQuery(params: InvoiceListParams = {}) {
  return queryOptions({
    queryKey: ["invoices", params],
    queryFn: offlineAwareQueryFn(() => listInvoices(params)),
  })
}

export function myInvoicesQuery(params: InvoiceListParams = {}) {
  return queryOptions({
    queryKey: ["invoices", "my", params],
    queryFn: offlineAwareQueryFn(() => listMyInvoices(params)),
  })
}

export function invoicePeriodsQuery(params: BillingPeriodParams = {}) {
  return queryOptions({
    queryKey: ["invoices", "periods", params],
    queryFn: offlineAwareQueryFn(() => listInvoicePeriods(params)),
  })
}

export function myInvoicePeriodsQuery(params: BillingPeriodParams = {}) {
  return queryOptions({
    queryKey: ["invoices", "my", "periods", params],
    queryFn: offlineAwareQueryFn(() => listMyInvoicePeriods(params)),
  })
}

export function invoiceDetailQuery(
  id: string,
  scope: "admin" | "parent" = "admin"
) {
  return queryOptions({
    queryKey: ["invoices", "detail", id],
    queryFn: offlineAwareQueryFn(() =>
      scope === "parent" ? getMyInvoice(id) : getInvoice(id)
    ),
  })
}

export function billingSummaryQuery(period: string) {
  return queryOptions({
    queryKey: ["billing", "summary", period],
    queryFn: offlineAwareQueryFn(() => getBillingSummary(period)),
  })
}

export function billingPreviewQuery(period: string) {
  return queryOptions({
    queryKey: ["billing", "preview", period],
    queryFn: offlineAwareQueryFn(() => getBillingPreview(period)),
  })
}

export function tutorPayoutsQuery(params: TutorPayoutListParams = {}) {
  return queryOptions({
    queryKey: ["tutor-payouts", params],
    queryFn: offlineAwareQueryFn(() => listTutorPayouts(params)),
  })
}

export function myTutorPayoutsQuery(params: TutorPayoutListParams = {}) {
  return queryOptions({
    queryKey: ["tutor-payouts", "my", params],
    queryFn: offlineAwareQueryFn(() => listMyTutorPayouts(params)),
  })
}

export function tutorPayoutPeriodsQuery(params: BillingPeriodParams = {}) {
  return queryOptions({
    queryKey: ["tutor-payouts", "periods", params],
    queryFn: offlineAwareQueryFn(() => listTutorPayoutPeriods(params)),
  })
}

export function myTutorPayoutPeriodsQuery(params: BillingPeriodParams = {}) {
  return queryOptions({
    queryKey: ["tutor-payouts", "my", "periods", params],
    queryFn: offlineAwareQueryFn(() => listMyTutorPayoutPeriods(params)),
  })
}

export function tutorPayoutDetailQuery(
  id: string,
  scope: "admin" | "tutor" = "admin"
) {
  return queryOptions({
    queryKey: ["tutor-payouts", "detail", id],
    queryFn: offlineAwareQueryFn(() =>
      scope === "tutor" ? getMyTutorPayout(id) : getTutorPayout(id)
    ),
  })
}

export function payoutSummaryQuery(period: string) {
  return queryOptions({
    queryKey: ["payout-runs", "summary", period],
    queryFn: offlineAwareQueryFn(() => getPayoutSummary(period)),
  })
}

export function payoutPreviewQuery(period: string) {
  return queryOptions({
    queryKey: ["payout-runs", "preview", period],
    queryFn: offlineAwareQueryFn(() => getPayoutPreview(period)),
  })
}
