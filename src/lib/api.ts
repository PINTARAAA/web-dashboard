import {
  ApiError,
  apiFetch,
  apiFetchBlob,
  setAccessToken,
  setAuthRefreshHandler,
} from "@/lib/http"
import { notifySessionInvalidated } from "@/lib/offline/session"

export type UserRole = "ADMIN" | "TUTOR" | "PARENT"
export type UserStatus = "ACTIVE" | "SUSPENDED"

export type PublicUser = {
  id: string
  name: string
  email: string | null
  phone: string | null
  role: UserRole
  status: UserStatus
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
}

export type AuthResponse = {
  accessToken: string
  user: PublicUser
}

export type LoginInput = {
  identifier: string
  password: string
}

export type RegisterInput = {
  name: string
  email?: string
  phone?: string
  password: string
}

export type MessageResponse = {
  message: string
}

let refreshRequest: Promise<AuthResponse | null> | null = null

export function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshRequest) {
    refreshRequest = apiFetch<AuthResponse>("/auth/refresh", {
      method: "POST",
      auth: false,
      skipRefresh: true,
    })
      .then((data) => {
        setAccessToken(data.accessToken)
        return data
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          setAccessToken(null)
          notifySessionInvalidated()
          return null
        }
        throw error
      })
      .finally(() => {
        refreshRequest = null
      })
  }

  return refreshRequest
}

setAuthRefreshHandler(async () => {
  const session = await refreshSession()
  return session ? { accessToken: session.accessToken } : null
})

export async function login(input: LoginInput) {
  const data = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: input,
    auth: false,
    skipRefresh: true,
  })
  setAccessToken(data.accessToken)
  return data
}

export async function register(input: RegisterInput) {
  const data = await apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: input,
    auth: false,
    skipRefresh: true,
  })
  setAccessToken(data.accessToken)
  return data
}

export async function logout() {
  try {
    return await apiFetch<MessageResponse>("/auth/logout", {
      method: "POST",
      auth: false,
      skipRefresh: true,
    })
  } finally {
    setAccessToken(null)
  }
}

export async function getMe() {
  return apiFetch<PublicUser>("/auth/me")
}

export async function forgotPassword(email: string) {
  return apiFetch<MessageResponse>("/auth/forgot-password", {
    method: "POST",
    body: { email },
    auth: false,
    skipRefresh: true,
  })
}

export async function updateMe(input: { name: string }) {
  return apiFetch<PublicUser>("/auth/me", {
    method: "PATCH",
    body: input,
  })
}

export async function uploadAvatar(photo: File) {
  const formData = new FormData()
  formData.set("photo", photo)

  return apiFetch<PublicUser>("/auth/me/avatar", {
    method: "POST",
    body: formData,
  })
}

export async function deleteAvatar() {
  return apiFetch<PublicUser>("/auth/me/avatar", {
    method: "DELETE",
  })
}

export function fetchUserAvatar(avatarUrl: string) {
  return apiFetchBlob(avatarUrl)
}

export async function changePassword(input: {
  currentPassword: string
  newPassword: string
}) {
  return apiFetch<MessageResponse>("/auth/me/change-password", {
    method: "POST",
    body: input,
  })
}

export async function resetPassword(input: {
  token: string
  newPassword: string
}) {
  return apiFetch<MessageResponse>("/auth/reset-password", {
    method: "POST",
    body: input,
    auth: false,
    skipRefresh: true,
  })
}
