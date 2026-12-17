import { Outlet, createRootRouteWithContext } from "@tanstack/react-router"
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools"

import {
  RouteError,
  RouteNotFound,
  RoutePending,
} from "@/components/route-fallbacks"
import { Toaster } from "@/components/ui/sonner"
import { sessionQuery } from "@/lib/queries"
import type { RouterContext } from "@/router"

export const Route = createRootRouteWithContext<RouterContext>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(sessionQuery),
  component: RootLayout,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
})

function RootLayout() {
  return (
    <>
      <Outlet />
      <Toaster />
      {import.meta.env.DEV ? (
        <TanStackRouterDevtools
          position="bottom-right"
          toggleButtonProps={{ style: { bottom: "120px" } }}
        />
      ) : null}
    </>
  )
}
