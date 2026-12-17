import { createFileRoute, redirect } from "@tanstack/react-router"

import { matchingSearchSchema } from "@/lib/search"

export const Route = createFileRoute(
  "/_authenticated/dashboard/registrations/$registrationId/matching"
)({
  validateSearch: matchingSearchSchema,
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/dashboard/registrations/$registrationId/onboarding",
      params,
    })
  },
  component: () => null,
})
