import {
  CalendarClockIcon,
  ClockIcon,
  HomeIcon,
  TargetIcon,
  UsersIcon,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SectionHeading } from "@/components/landing/section-heading"
import { ABOUT_VALUES } from "@/lib/landing-content"

const VALUE_ICONS = {
  target: TargetIcon,
  clock: ClockIcon,
  users: UsersIcon,
  calendar: CalendarClockIcon,
} as const

export function AboutSection() {
  return (
    <section id="tentang-kami" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:px-8">
        <div className="flex flex-col">
          <SectionHeading
            eyebrow="Tentang Kami"
            title="Belajar bukan sekadar mengejar nilai, tetapi membangun rasa ingin tahu."
          />

          <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p>
              LBB Jelajah Ilmu adalah bimbingan belajar privat yang mendampingi
              anak sejak TK hingga SMA, serta program Intensif SNBT. Kami
              percaya setiap anak dapat berkembang ketika belajar dilakukan
              dengan cara yang sesuai dengan kebutuhannya.
            </p>
            <p>
              Melalui pendaftaran yang jelas, pencocokan tutor yang cermat, dan
              pencatatan setiap sesi, kami membantu keluarga tetap terlibat
              dalam perjalanan belajar anak.
            </p>
          </div>

          <div className="mt-8 flex gap-4 rounded-2xl border border-primary/15 bg-primary/5 p-5 dark:border-chart-1/20 dark:bg-chart-1/5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HomeIcon className="size-5" />
            </span>
            <div>
              <p className="font-medium text-foreground">
                Les privat, langsung di rumah.
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Tutor datang ke rumah siswa sesuai jadwal yang telah disepakati,
                sehingga anak belajar di lingkungan yang nyaman.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {ABOUT_VALUES.map((value) => {
            const Icon = VALUE_ICONS[value.icon]
            return (
              <Card key={value.title} size="sm" className="h-full">
                <CardHeader className="gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-chart-1/10 dark:text-chart-1">
                    <Icon className="size-5" />
                  </span>
                  <CardTitle className="text-base font-semibold">
                    {value.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
