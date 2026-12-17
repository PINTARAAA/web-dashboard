import { Link, createFileRoute } from "@tanstack/react-router"

import { RouteNotFound } from "@/components/route-fallbacks"

export const Route = createFileRoute("/$")({
  component: CatchAllPage,
})

function CatchAllPage() {
  const { _splat } = Route.useParams()

  return (
    <div className="flex flex-col gap-4 py-8">
      <RouteNotFound />
      <p className="text-center text-xs text-muted-foreground">
        No route matched <span className="font-mono">/{_splat}</span>
      </p>
      <p className="text-center text-sm">
        <Link to="/">Back home</Link>
      </p>
    </div>
  )
}
