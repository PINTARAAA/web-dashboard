import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { TutorProfileEditor } from "@/components/tutors/tutor-profile-editor"
import { sessionQuery } from "@/lib/queries"
import { myTutorProfileQuery } from "@/lib/tutors"

export const Route = createFileRoute(
  "/_authenticated/dashboard/tutor-profile"
)({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (!session.user || session.user.role !== "TUTOR") {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: TutorProfilePage,
})

function TutorProfilePage() {
  const { data: tutor } = useSuspenseQuery(myTutorProfileQuery)

  return (
    <>
      <PageHeader items={[{ label: "Profil Tutor" }]} />
      <PageContent>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Profil Tutor
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Lengkapi data profil, lokasi, kemampuan ajar, dan ketersediaan
            waktu mengajar Anda.
          </p>
        </div>
        <TutorProfileEditor tutor={tutor} isSelf />
      </PageContent>
    </>
  )
}
