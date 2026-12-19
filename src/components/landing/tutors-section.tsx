import { useState } from "react"
import { UserRoundIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { HorizontalCarousel } from "@/components/landing/horizontal-carousel"
import { SectionHeading } from "@/components/landing/section-heading"
import { apiAssetUrl } from "@/lib/http"
import type { PublicTutor } from "@/lib/public-landing"

function getInitials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean)
  const meaningful = parts.filter(
    (part) => !/^(kak|kakak|bu|ibu|pak|bapak)$/i.test(part)
  )
  const source = meaningful.length > 0 ? meaningful : parts
  return (
    source
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  )
}

function TutorVisual({ tutor }: { tutor: PublicTutor }) {
  const [failed, setFailed] = useState(false)
  const src = tutor.avatarUrl ? apiAssetUrl(tutor.avatarUrl) : null

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`Foto ${tutor.name}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="aspect-[4/3] w-full object-cover"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="flex aspect-[4/3] w-full items-center justify-center bg-primary/10 dark:bg-chart-1/10"
    >
      {getInitials(tutor.name) === "?" ? (
        <UserRoundIcon className="size-12 text-primary/60 dark:text-chart-1/60" />
      ) : (
        <span className="flex size-16 items-center justify-center rounded-full bg-background font-heading text-xl font-semibold text-primary ring-1 ring-primary/15 dark:text-chart-1 dark:ring-chart-1/20">
          {getInitials(tutor.name)}
        </span>
      )}
    </div>
  )
}

function TutorCard({ tutor }: { tutor: PublicTutor }) {
  return (
    <Card size="sm" className="h-full gap-0 pt-0">
      <TutorVisual tutor={tutor} />
      <CardContent className="gap-1.5 pt-4">
        <CardTitle className="text-base font-semibold">{tutor.name}</CardTitle>
        <CardDescription className="text-xs leading-relaxed">
          {tutor.lastEducation ?? "Tutor LBB Jelajah Ilmu"}
        </CardDescription>
      </CardContent>
    </Card>
  )
}

export function TutorsSection({
  tutors,
  isLoading,
  isError,
}: {
  tutors: PublicTutor[]
  isLoading: boolean
  isError: boolean
}) {
  return (
    <section id="tutor" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          align="center"
          eyebrow="Tutor Kami"
          title="Tutor Berpengalaman"
          description="Dipandu oleh tutor yang memahami cara anak belajar. Setiap tutor dipilih sesuai jenjang, mata pelajaran, dan kebutuhan siswa."
        />

        <div className="mt-10">
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Card
                  key={index}
                  size="sm"
                  className="gap-0 pt-0"
                  aria-hidden="true"
                >
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <CardContent className="gap-2 pt-4">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : isError || tutors.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center">
              <p className="font-medium text-foreground">
                Informasi tutor sedang diperbarui.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Silakan hubungi kami melalui WhatsApp untuk informasi tutor yang
                tersedia.
              </p>
            </div>
          ) : (
            <HorizontalCarousel
              ariaLabel="Daftar tutor Jelajah Ilmu"
              centerWhenFits
              autoplay
              loop
              items={tutors}
              getKey={(tutor) => tutor.id}
              itemClassName="w-full sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]"
              renderItem={(tutor) => <TutorCard tutor={tutor} />}
            />
          )}
        </div>
      </div>
    </section>
  )
}
