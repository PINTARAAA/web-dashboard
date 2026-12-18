import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { StudentForm } from "@/components/students/student-form"
import { ApiError } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { studentQuery } from "@/lib/students"

export const Route = createFileRoute(
  "/_authenticated/dashboard/students/$studentId/edit"
)({
  beforeLoad: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)
    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
    try {
      await context.queryClient.ensureQueryData(studentQuery(params.studentId))
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw redirect({ to: "/dashboard/students" })
      }
      throw error
    }
  },
  component: EditStudentPage,
})

function EditStudentPage() {
  const { studentId } = Route.useParams()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const { data: student } = useSuspenseQuery(studentQuery(studentId))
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
          {
            label: student.name,
            to: "/dashboard/students/$studentId",
            params: { studentId: student.id } as never,
          },
          { label: "Edit" },
        ]}
      />
      <PageContent>
        <StudentForm mode="edit" role={user.role} student={student} />
      </PageContent>
    </>
  )
}
