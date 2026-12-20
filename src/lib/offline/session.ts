import type { QueryClient } from "@tanstack/react-query"

import { clearPersistedQueryCache } from "./persister"

let sessionInvalidatedHandler: (() => void | Promise<void>) | null = null
let sessionRefreshedHandler: ((user: { id: string }) => void) | null = null

export function setSessionInvalidatedHandler(
  handler: (() => void | Promise<void>) | null
) {
  sessionInvalidatedHandler = handler
}

export function notifySessionInvalidated() {
  const handler = sessionInvalidatedHandler
  if (handler) {
    void handler()
  }
}

export function setSessionRefreshedHandler(
  handler: ((user: { id: string }) => void) | null
) {
  sessionRefreshedHandler = handler
}

export function notifySessionRefreshed(user: { id: string }) {
  sessionRefreshedHandler?.(user)
}

export async function beginFreshSession(queryClient: QueryClient) {
  queryClient.removeQueries()
  await clearPersistedQueryCache()
}

export async function clearClientSession(
  queryClient: QueryClient,
  sessionKey: readonly unknown[]
) {
  queryClient.removeQueries()
  queryClient.setQueryData(sessionKey, { user: null })
  await clearPersistedQueryCache()
}
