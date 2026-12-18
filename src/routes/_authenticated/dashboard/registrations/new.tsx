import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { RegistrationForm } from "@/components/registrations/registration-form"
import { sessionQuery } from "@/lib/queries"

const newRegistrationSearchSchema = z.object({
  studentId: z.string().optional().catch(undefined),
  mode: z.enum(["EXISTING", "NEW"]).optional().catch(undefined),
})

export const Route = createFileRoute(
  "/_authenticated/dashboard/registrations/new"
)({
  validateSearch: newRegistrationSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: CreateRegistrationPage,
})

function CreateRegistrationPage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const search = Route.useSearch()
  const user = session.user

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Pendaftaran Siswa", to: "/dashboard/registrations" },
          { label: "Daftarkan Siswa" },
        ]}
      />
      <PageContent>
        <RegistrationForm
          mode="create"
          role={user.role}
          initialStudentId={search.studentId}
          initialMode={search.mode}
        />
      </PageContent>
    </>
  )
}
