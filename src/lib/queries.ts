import { queryOptions } from "@tanstack/react-query"

import { refreshSession, type PublicUser } from "@/lib/api"
import { ApiError } from "@/lib/http"
import { OfflineError, isOffline } from "@/lib/offline/errors"

export type Session = {
  user: PublicUser | null
}

const SESSION_QUERY_KEY = ["auth", "session"] as const

export const sessionQuery = queryOptions({
  queryKey: SESSION_QUERY_KEY,
  queryFn: async ({ client }): Promise<Session> => {
    if (isOffline()) {
      return client.getQueryData<Session>(SESSION_QUERY_KEY) ?? { user: null }
    }
    try {
      const session = await refreshSession()
      return { user: session?.user ?? null }
    } catch (error) {
      if (
        error instanceof OfflineError ||
        (error instanceof ApiError && error.status === 0)
      ) {
        return client.getQueryData<Session>(SESSION_QUERY_KEY) ?? { user: null }
      }
      throw error
    }
  },
  staleTime: Infinity,
  gcTime: Infinity,
  retry: false,
  refetchOnWindowFocus: false,
})
