import type { QueryClient } from "@tanstack/react-query"

const DAY_MS = 24 * 60 * 60 * 1000

export const MAX_RETENTION_MS = 30 * DAY_MS
export const MAX_PERSISTED_QUERIES = 200

const RETENTION_BY_ROOT: Record<string, number> = {
  auth: 30 * DAY_MS,
  schedules: 30 * DAY_MS,
  "education-levels": 30 * DAY_MS,
  subjects: 30 * DAY_MS,
  tutors: 30 * DAY_MS,
  students: 7 * DAY_MS,
  registrations: 7 * DAY_MS,
  sessions: 7 * DAY_MS,
  "lesson-requests": 7 * DAY_MS,
  offers: 7 * DAY_MS,
  assignments: 7 * DAY_MS,
  activities: 7 * DAY_MS,
  users: 7 * DAY_MS,
  public: 7 * DAY_MS,
  dashboard: DAY_MS,
  notifications: DAY_MS,
  invoices: DAY_MS,
  billing: DAY_MS,
  "tutor-payouts": DAY_MS,
  "payout-runs": DAY_MS,
  matching: DAY_MS,
}

const DEFAULT_RETENTION_MS = DAY_MS

type PersistableQueryLike = {
  queryKey: readonly unknown[]
  state: {
    data?: unknown
    dataUpdatedAt?: number
    status?: string
  }
}

export function getQueryRetentionMs(queryKey: readonly unknown[]) {
  const root = typeof queryKey[0] === "string" ? queryKey[0] : null
  if (!root) {
    return null
  }
  if (root === "avatar") {
    return null
  }
  if (root === "sessions" && queryKey[1] === "photo") {
    return null
  }
  return RETENTION_BY_ROOT[root] ?? DEFAULT_RETENTION_MS
}

export function isQueryPersistable(
  query: PersistableQueryLike,
  now = Date.now()
) {
  if (query.state.status !== undefined && query.state.status !== "success") {
    return false
  }
  if (query.state.data === undefined) {
    return false
  }
  if (typeof Blob !== "undefined" && query.state.data instanceof Blob) {
    return false
  }
  const retention = getQueryRetentionMs(query.queryKey)
  if (retention === null) {
    return false
  }
  const updatedAt = query.state.dataUpdatedAt ?? 0
  if (updatedAt <= 0) {
    return false
  }
  return now - updatedAt <= retention
}

export function pruneQueries<T extends PersistableQueryLike>(
  queries: T[],
  now = Date.now()
) {
  return queries
    .filter((query) => isQueryPersistable(query, now))
    .sort((a, b) => (b.state.dataUpdatedAt ?? 0) - (a.state.dataUpdatedAt ?? 0))
    .slice(0, MAX_PERSISTED_QUERIES)
}

export function isQueryDehydratable(query: {
  queryKey: readonly unknown[]
  state: {
    data?: unknown
    dataUpdatedAt?: number
    status?: string
  }
}) {
  return isQueryPersistable(query, Date.now())
}

export function purgeExpiredQueries(queryClient: QueryClient) {
  const now = Date.now()
  queryClient.removeQueries({
    predicate: (query) => {
      const retention = getQueryRetentionMs(query.queryKey)
      if (retention === null) {
        return false
      }
      const updatedAt = query.state.dataUpdatedAt
      return updatedAt > 0 && now - updatedAt > retention
    },
  })
}
