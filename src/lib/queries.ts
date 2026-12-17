import { queryOptions } from "@tanstack/react-query"

import { refreshSession, type PublicUser } from "@/lib/api"

export type Session = {
  user: PublicUser | null
}

export const sessionQuery = queryOptions({
  queryKey: ["auth", "session"],
  queryFn: async (): Promise<Session> => {
    const session = await refreshSession()
    return { user: session?.user ?? null }
  },
  staleTime: Infinity,
  gcTime: Infinity,
  retry: false,
  refetchOnWindowFocus: false,
})
