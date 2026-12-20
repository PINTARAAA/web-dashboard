import { StrictMode } from "react"
import { useIsRestoring } from "@tanstack/react-query"
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client"
import { RouterProvider } from "@tanstack/react-router"
import { createRoot } from "react-dom/client"

import "./index.css"
import "@/lib/pwa-install"
import { OfflineSync } from "@/components/offline/offline-sync"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { TooltipProvider } from "@/components/ui/tooltip"
import { refreshSession } from "@/lib/api"
import { clearPersistedQueryCache } from "@/lib/offline/persister"
import {
  persistOptions,
  saveCurrentQueryCache,
} from "@/lib/offline/persist-options"
import {
  setSessionInvalidatedHandler,
  setSessionRefreshedHandler,
} from "@/lib/offline/session"
import { sessionQuery, type Session } from "@/lib/queries"
import { queryClient, router } from "@/router.tsx"

setSessionInvalidatedHandler(() => {
  queryClient.setQueryData<Session>(sessionQuery.queryKey, { user: null })
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== "auth",
  })
  void clearPersistedQueryCache()
})

setSessionRefreshedHandler((user) => {
  queryClient.setQueryData<Session>(sessionQuery.queryKey, {
    user: user as Session["user"],
  })
})

async function revalidateSessionOnBoot() {
  if (!navigator.onLine) {
    return
  }
  const TIMEOUT = Symbol("timeout")
  let timer: number | undefined
  try {
    const result = await Promise.race([
      refreshSession(),
      new Promise<typeof TIMEOUT>((resolve) => {
        timer = window.setTimeout(() => resolve(TIMEOUT), 5000)
      }),
    ])
    if (result === TIMEOUT) {
      return
    }
    queryClient.setQueryData<Session>(sessionQuery.queryKey, {
      user: result?.user ?? null,
    })
    if (result?.user) {
      await saveCurrentQueryCache(queryClient)
    }
  } catch {
    // Keep the persisted session when the network is unreachable.
  } finally {
    if (timer !== undefined) {
      window.clearTimeout(timer)
    }
  }
}

function AppShell() {
  const isRestoring = useIsRestoring()

  if (isRestoring) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        Memuat aplikasi…
      </div>
    )
  }

  return (
    <>
      <OfflineSync />
      <RouterProvider router={router} />
    </>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={persistOptions}
        onSuccess={() => revalidateSessionOnBoot()}
      >
        <TooltipProvider>
          <AppShell />
        </TooltipProvider>
      </PersistQueryClientProvider>
    </ThemeProvider>
  </StrictMode>
)
