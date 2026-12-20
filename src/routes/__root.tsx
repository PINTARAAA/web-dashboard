import { Outlet, createRootRouteWithContext } from "@tanstack/react-router"
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools"

import { OfflineBanner } from "@/components/offline/offline-banner"
import { PwaUpdatePrompt } from "@/components/offline/pwa-update-prompt"
import {
  RouteError,
  RouteNotFound,
  RoutePending,
} from "@/components/route-fallbacks"
import { Toaster } from "@/components/ui/sonner"
import type { RouterContext } from "@/router"

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
})

function RootLayout() {
  return (
    <>
      <OfflineBanner />
      <Outlet />
      <Toaster />
      <PwaUpdatePrompt />
      {import.meta.env.DEV ? (
        <TanStackRouterDevtools
          position="bottom-right"
          toggleButtonProps={{ style: { bottom: "120px" } }}
        />
      ) : null}
    </>
  )
}
