import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { ArrowLeftIcon } from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { TutorProfileEditor } from "@/components/tutors/tutor-profile-editor"
import { UserAvatar } from "@/components/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { tutorStatusLabels, tutorQuery } from "@/lib/tutors"

export const Route = createFileRoute(
  "/_authenticated/dashboard/tutors/$tutorId"
)({
  beforeLoad: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (!session.user || session.user.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }

    try {
      await context.queryClient.ensureQueryData(tutorQuery(params.tutorId))
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw redirect({ to: "/dashboard/tutors" })
      }
      throw error
    }
  },
  component: TutorDetailPage,
})

function TutorDetailPage() {
  const { tutorId } = Route.useParams()
  const navigate = Route.useNavigate()
  const { data: tutor } = useSuspenseQuery(tutorQuery(tutorId))

  return (
    <>
      <PageHeader
        items={[
          { label: "Tutor", to: "/dashboard/tutors" },
          { label: tutor.name },
        ]}
      />
      <PageContent>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 md:gap-6">
          <div className="flex flex-col gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2.5 w-fit text-muted-foreground"
              onClick={() => void navigate({ to: "/dashboard/tutors" })}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Kembali ke daftar
            </Button>
            <div className="flex items-center gap-4">
              <UserAvatar
                name={tutor.name}
                avatarUrl={tutor.avatarUrl}
                size="lg"
                className="size-16 shrink-0"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight">
                  {tutor.name}
                </h1>
                <Badge
                  variant={
                    tutor.status === "ACTIVE" ? "secondary" : "destructive"
                  }
                >
                  {tutorStatusLabels[tutor.status]}
                </Badge>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Kelola profil, kemampuan ajar, dan ketersediaan waktu tutor.
            </p>
          </div>
          <TutorProfileEditor tutor={tutor} />
        </div>
      </PageContent>
    </>
  )
}
