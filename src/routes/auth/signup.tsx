import { createFileRoute } from "@tanstack/react-router"

import { SignupForm } from "@/components/auth/signup-form"
import { signupSearchSchema } from "@/lib/search"

export const Route = createFileRoute("/auth/signup")({
  validateSearch: signupSearchSchema,
  component: SignupPage,
})

function SignupPage() {
  const { redirect } = Route.useSearch()

  return <SignupForm redirect={redirect} />
}
