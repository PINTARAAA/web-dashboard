import { createFileRoute } from "@tanstack/react-router"

import { LoginForm } from "@/components/auth/login-form"
import { loginSearchSchema } from "@/lib/search"

export const Route = createFileRoute("/auth/login")({
  validateSearch: loginSearchSchema,
  component: LoginPage,
})

function LoginPage() {
  const { redirect } = Route.useSearch()

  return <LoginForm redirect={redirect} />
}
