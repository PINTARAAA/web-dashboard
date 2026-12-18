import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { StudentForm } from "@/components/students/student-form"
import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute("/_authenticated/dashboard/students/new")(
  {
    beforeLoad: async ({ context }) => {
      const session = await context.queryClient.ensureQueryData(sessionQuery)
      if (
        !session.user ||
        (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
      ) {
        throw redirect({ to: "/dashboard" })
      }
    },
    component: NewStudentPage,
  }
)

function NewStudentPage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  if (!user) return null

  return (
    <>
      <PageHeader
        items={[
          {
            label: user.role === "ADMIN" ? "Data Siswa" : "Anak Saya",
            to: "/dashboard/students",
          },
          { label: "Tambah" },
        ]}
      />
      <PageContent>
        <StudentForm mode="create" role={user.role} />
      </PageContent>
    </>
  )
}
