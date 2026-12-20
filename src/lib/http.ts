import {
  OfflineError,
  OFFLINE_ACTION_MESSAGE,
  OFFLINE_DATA_MESSAGE,
  isOffline,
} from "@/lib/offline/errors"

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

type ApiErrorBody = {
  statusCode?: number
  message?: string | string[]
  error?: string
}

export class ApiError extends Error {
  status: number
  errors: string[]

  constructor(status: number, message: string, errors: string[] = []) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.errors = errors
  }
}

type RefreshHandler = () => Promise<{ accessToken: string } | null>

type RequestOptions = {
  method?: string
  body?: unknown
  auth?: boolean
  skipRefresh?: boolean
}

let accessToken: string | null = null
let refreshHandler: RefreshHandler | null = null
let refreshPromise: Promise<string | null> | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function apiAssetUrl(path: string) {
  if (
    /^(?:https?:)?\/\//i.test(path) ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path
  }
  const base = API_BASE_URL.replace(/\/$/, "")
  return `${base}${path.startsWith("/") ? path : `/${path}`}`
}

export function setAuthRefreshHandler(handler: RefreshHandler) {
  refreshHandler = handler
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      if (!refreshHandler) {
        return null
      }

      try {
        const result = await refreshHandler()
        if (result?.accessToken) {
          accessToken = result.accessToken
          return result.accessToken
        }
      } catch {
        // The refresh token is missing, expired, or revoked.
      }

      accessToken = null
      return null
    })().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

async function send(path: string, options: RequestOptions) {
  const method = options.method ?? "GET"

  if (isOffline()) {
    throw new OfflineError(
      method === "GET" ? OFFLINE_DATA_MESSAGE : OFFLINE_ACTION_MESSAGE
    )
  }

  const headers = new Headers()
  const isFormData = options.body instanceof FormData

  if (options.body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json")
  }

  if (options.auth !== false && accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`)
  }

  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      credentials: "include",
    })
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "AbortError" || error.name === "OfflineError")
    ) {
      throw error
    }
    throw new ApiError(
      0,
      isOffline()
        ? OFFLINE_DATA_MESSAGE
        : "Tidak dapat terhubung ke server. Periksa koneksi internet Anda."
    )
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? ""
  const data: unknown = contentType.includes("application/json")
    ? await response.json()
    : undefined

  if (!response.ok) {
    const body = (data ?? {}) as ApiErrorBody
    const errors = Array.isArray(body.message)
      ? body.message
      : body.message
        ? [body.message]
        : []
    const message =
      errors[0] ?? body.error ?? `Request failed (${response.status})`

    throw new ApiError(response.status, message, errors)
  }

  return data as T
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { auth = true, skipRefresh = false, ...init } = options
  let response = await send(path, init)

  if (response.status === 401 && auth && !skipRefresh) {
    const token = await refreshAccessToken()
    if (token) {
      response = await send(path, init)
    }
  }

  return parseResponse<T>(response)
}

export async function apiFetchBlob(
  path: string,
  options: RequestOptions = {}
): Promise<Blob> {
  const { auth = true, skipRefresh = false, ...init } = options
  let response = await send(path, init)

  if (response.status === 401 && auth && !skipRefresh) {
    const token = await refreshAccessToken()
    if (token) {
      response = await send(path, init)
    }
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? ""
    const data: unknown = contentType.includes("application/json")
      ? await response.json()
      : undefined
    const body = (data ?? {}) as ApiErrorBody
    const errors = Array.isArray(body.message)
      ? body.message
      : body.message
        ? [body.message]
        : []
    const message =
      errors[0] ?? body.error ?? `Request failed (${response.status})`
    throw new ApiError(response.status, message, errors)
  }

  return response.blob()
}

export function getErrorMessage(
  error: unknown,
  fallback = "Terjadi kesalahan. Silakan coba lagi."
) {
  if (error instanceof OfflineError) {
    return error.message
  }

  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}
