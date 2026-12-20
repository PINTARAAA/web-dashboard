import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type NotificationType =
  | "LESSON_REQUEST_REMINDER"
  | "INVOICE_DUE_SOON"
  | "INVOICE_OVERDUE"
  | "LESSON_REQUEST_CREATED"
  | "LESSON_REQUEST_COUNTER_OFFERED"
  | "LESSON_REQUEST_ACCEPTED"
  | "LESSON_REQUEST_REJECTED"
  | "LESSON_REQUEST_CANCELLED"
  | "LESSON_REQUEST_ADMIN_APPROVED"
  | "LESSON_REQUEST_ADMIN_REJECTED"
  | "LESSON_REQUEST_REVOKED"
  | "TUTOR_OFFER"
  | "INVOICE_ISSUED"
  | "SESSION_ATTENDANCE_VERIFICATION"

export type NotificationItem = {
  id: string
  type: NotificationType
  title: string
  body: string
  linkPath: string | null
  entityType: string
  entityId: string
  payload: Record<string, unknown>
  readAt: string | null
  createdAt: string
}

export type NotificationListResponse = {
  data: NotificationItem[]
  total: number
  page: number
  limit: number
  totalPages: number
  unreadCount: number
}

export type NotificationListParams = {
  page?: number
  limit?: number
  unreadOnly?: boolean
}

export type UnreadCountResponse = {
  unreadCount: number
}

export type MarkAllReadResponse = {
  message: string
  updated: number
}

export function listNotifications(
  params: NotificationListParams = {}
): Promise<NotificationListResponse> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.unreadOnly) search.set("unreadOnly", "true")
  const query = search.toString()
  return apiFetch<NotificationListResponse>(
    `/notifications${query ? `?${query}` : ""}`
  )
}

export function fetchUnreadCount(): Promise<UnreadCountResponse> {
  return apiFetch<UnreadCountResponse>("/notifications/unread-count")
}

export function markNotificationRead(id: string): Promise<NotificationItem> {
  return apiFetch<NotificationItem>(`/notifications/${id}/read`, {
    method: "PATCH",
  })
}

export function markAllNotificationsRead(): Promise<MarkAllReadResponse> {
  return apiFetch<MarkAllReadResponse>("/notifications/read-all", {
    method: "POST",
  })
}

export function notificationsQuery(params: NotificationListParams) {
  return queryOptions({
    queryKey: ["notifications", "list", params],
    queryFn: offlineAwareQueryFn(() => listNotifications(params)),
  })
}

export const unreadCountQuery = queryOptions({
  queryKey: ["notifications", "unread-count"],
  queryFn: offlineAwareQueryFn(fetchUnreadCount),
  staleTime: 30_000,
})
