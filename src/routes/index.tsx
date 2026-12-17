import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"

import { buttonVariants } from "@/components/ui/button"
import { sessionQuery } from "@/lib/queries"
import { landingSearchSchema } from "@/lib/search"

export const Route = createFileRoute("/")({
  validateSearch: landingSearchSchema,
  component: LandingPage,
})

function LandingPage() {
  const { ref } = Route.useSearch()
  const { data: session } = useSuspenseQuery(sessionQuery)

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-8 p-6">
      <header className="flex items-center gap-4">
        <Link to="/" className="font-medium">
          Acme
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {session.user ? (
            <Link to="/dashboard" className={buttonVariants()}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/auth/login"
                className={buttonVariants({ variant: "ghost" })}
              >
                Masuk
              </Link>
              <Link to="/auth/signup" className={buttonVariants()}>
                Daftar
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="flex flex-col gap-6 py-12">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">Welcome to Acme</h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            A TanStack Router template with typed params, URL search state,
            route loaders, intent preloading and automatic code splitting.
          </p>
          {ref ? (
            <p className="text-sm">
              Referred by <span className="font-mono">{ref}</span>
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Link
            to="/auth/login"
            search={{ redirect: "/dashboard" }}
            className={buttonVariants()}
          >
            Masuk
          </Link>
          <Link
            to="/auth/signup"
            className={buttonVariants({ variant: "outline" })}
          >
            Daftar
          </Link>
        </div>
      </section>
    </div>
  )
}
