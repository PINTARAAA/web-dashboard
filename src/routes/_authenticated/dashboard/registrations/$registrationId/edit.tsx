import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { RegistrationForm } from "@/components/registrations/registration-form"
import { ApiError } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { registrationQuery } from "@/lib/registrations"

export const Route = createFileRoute(
  "/_authenticated/dashboard/registrations/$registrationId/edit"
)({
  beforeLoad: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }

    let detail
    try {
      detail = await context.queryClient.ensureQueryData(
        registrationQuery(params.registrationId)
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw redirect({ to: "/dashboard/registrations" })
      }
      throw error
    }

    if (session.user.role === "PARENT" && detail.status === "VERIFIED") {
      throw redirect({
        to: "/dashboard/registrations/$registrationId",
        params: { registrationId: params.registrationId },
      })
    }
  },
  component: EditRegistrationPage,
})

function EditRegistrationPage() {
  const { registrationId } = Route.useParams()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const { data: detail } = useSuspenseQuery(registrationQuery(registrationId))
  const user = session.user

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Pendaftaran Siswa", to: "/dashboard/registrations" },
          {
            label: detail.student.name,
            to: "/dashboard/registrations/$registrationId",
            params: { registrationId: detail.id } as never,
          },
          { label: "Edit" },
        ]}
      />
      <PageContent>
        <RegistrationForm
          mode="edit"
          role={user.role}
          registration={detail}
        />
      </PageContent>
    </>
  )
}
