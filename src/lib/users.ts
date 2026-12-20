import { queryOptions } from "@tanstack/react-query"

import type {
  MessageResponse,
  PublicUser,
  UserRole,
  UserStatus,
} from "@/lib/api"
import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type UserSortKey =
  "name" | "email" | "phone" | "role" | "status" | "createdAt" | "updatedAt"

export type UsersListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: UserSortKey
  sortOrder?: "asc" | "desc"
  role?: UserRole
  status?: UserStatus
}

export type UsersListResponse = {
  data: PublicUser[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type CreateUserInput = {
  name: string
  email?: string
  phone?: string
  password: string
  role: UserRole
}

export function listUsers(params: UsersListParams = {}) {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return apiFetch<UsersListResponse>(`/users${query ? `?${query}` : ""}`)
}

export function getUser(id: string) {
  return apiFetch<PublicUser>(`/users/${id}`)
}

export type UpdateUserInput = {
  name?: string
  email?: string | null
  phone?: string | null
}

export function createUser(input: CreateUserInput) {
  return apiFetch<PublicUser>("/users", {
    method: "POST",
    body: input,
  })
}

export function updateUser(id: string, input: UpdateUserInput) {
  return apiFetch<PublicUser>(`/users/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function uploadUserAvatar(id: string, photo: File) {
  const formData = new FormData()
  formData.set("photo", photo)
  return apiFetch<PublicUser>(`/users/${id}/avatar`, {
    method: "POST",
    body: formData,
  })
}

export function deleteUserAvatar(id: string) {
  return apiFetch<PublicUser>(`/users/${id}/avatar`, {
    method: "DELETE",
  })
}

export function updateUserStatus(id: string, status: UserStatus) {
  return apiFetch<PublicUser>(`/users/${id}/status`, {
    method: "PATCH",
    body: { status },
  })
}

export function resetUserPassword(id: string, newPassword: string) {
  return apiFetch<MessageResponse>(`/users/${id}/password`, {
    method: "PATCH",
    body: { newPassword },
  })
}

export function usersQuery(params: UsersListParams) {
  return queryOptions({
    queryKey: ["users", params],
    queryFn: offlineAwareQueryFn(() => listUsers(params)),
  })
}
