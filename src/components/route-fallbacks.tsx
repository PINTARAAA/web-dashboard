import type { ErrorComponentProps } from "@tanstack/react-router"
import { Link, useRouter } from "@tanstack/react-router"

import { Button, buttonVariants } from "@/components/ui/button"
import { useOnlineStatus } from "@/hooks/use-online-status"
import { ApiError } from "@/lib/http"
import { OfflineError } from "@/lib/offline/errors"

export function RoutePending() {
  const online = useOnlineStatus()

  return (
    <div className="flex min-h-40 items-center justify-center p-6 text-sm text-muted-foreground">
      {online ? "Loading…" : "Menunggu koneksi internet…"}
    </div>
  )
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  const message = error instanceof Error ? error.message : String(error)
  const isOfflineError =
    error instanceof OfflineError ||
    (error instanceof ApiError && error.status === 0)

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-lg font-semibold">
        {isOfflineError ? "Mode offline" : "Something went wrong"}
      </h1>
      <p className="text-sm text-muted-foreground">
        {isOfflineError
          ? message ||
            "Anda sedang offline dan data ini belum tersimpan di perangkat."
          : message}
      </p>
      <div className="flex gap-2">
        <Button
          onClick={() => {
            reset()
            void router.invalidate()
          }}
        >
          Try again
        </Button>
        <Link to="/" className={buttonVariants({ variant: "outline" })}>
          Back home
        </Link>
      </div>
    </div>
  )
}

export function RouteNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-lg font-semibold">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        The page you are looking for does not exist.
      </p>
      <Link to="/" className={buttonVariants({ variant: "outline" })}>
        Back home
      </Link>
    </div>
  )
}
