import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { ProfileSettings } from "@/components/profile/profile-settings"
import { TutorProfileEditor } from "@/components/tutors/tutor-profile-editor"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { myTutorProfileQuery } from "@/lib/tutors"

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  component: ProfilePage,
})

function TutorProfileSections() {
  const {
    data: tutor,
    isPending,
    isError,
    error,
  } = useQuery(myTutorProfileQuery)

  if (isPending) {
    return (
      <div className="grid grid-cols-1 gap-8 py-10 md:grid-cols-12 md:gap-10">
        <div className="md:col-span-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3.5 w-full" />
        </div>
        <div className="flex flex-col gap-4 md:col-span-8">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    )
  }

  if (isError || !tutor) {
    return (
      <p className="py-10 text-sm text-destructive">
        {getErrorMessage(error, "Gagal memuat profil tutor.")}
      </p>
    )
  }

  return <TutorProfileEditor tutor={tutor} isSelf />
}

function ProfilePage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user

  if (!user) {
    return null
  }

  const isTutor = user.role === "TUTOR"

  return (
    <>
      <PageHeader items={[{ label: "Profil Saya" }]} />
      <PageContent>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 md:gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Profil Saya
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isTutor
                ? "Kelola foto profil, nama, data tutor, dan keamanan akun Anda."
                : "Kelola foto profil, nama, dan keamanan akun Anda."}
            </p>
          </div>
          <ProfileSettings
            user={user}
            tutorContent={isTutor ? <TutorProfileSections /> : undefined}
          />
        </div>
      </PageContent>
    </>
  )
}
