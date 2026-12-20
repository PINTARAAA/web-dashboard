import { MutationCache, QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import { toast } from "sonner"

import { OfflineError } from "@/lib/offline/errors"
import { routeTree } from "@/routeTree.gen"

export type RouterContext = {
  queryClient: QueryClient
}

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => {
      if (error instanceof OfflineError) {
        toast.error(error.message, { id: "offline-action" })
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: Infinity,
      networkMode: "always",
      retry: (failureCount, error) => {
        if (error instanceof OfflineError) {
          return false
        }
        return failureCount < 1
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      networkMode: "always",
      retry: false,
    },
  },
})

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadDelay: 50,
  defaultPreloadStaleTime: 30_000,
  defaultPendingMs: 200,
  defaultPendingMinMs: 400,
  scrollRestoration: true,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
