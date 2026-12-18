import { createFileRoute } from "@tanstack/react-router"

import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { resetPasswordSearchSchema } from "@/lib/search"

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: resetPasswordSearchSchema,
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const { token } = Route.useSearch()

  return <ResetPasswordForm token={token} />
}
