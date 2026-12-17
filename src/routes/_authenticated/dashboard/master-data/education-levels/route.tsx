import { Outlet, createFileRoute, redirect } from "@tanstack/react-router"

import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute(
  "/_authenticated/dashboard/master-data/education-levels"
)({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (session.user?.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: EducationLevelsLayout,
})

function EducationLevelsLayout() {
  return <Outlet />
}
