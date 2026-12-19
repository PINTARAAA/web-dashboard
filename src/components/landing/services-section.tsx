import { Link } from "@tanstack/react-router"
import {
  ArrowRightIcon,
  BookOpenIcon,
  GraduationCapIcon,
  PuzzleIcon,
  SchoolIcon,
  TargetIcon,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { HorizontalCarousel } from "@/components/landing/horizontal-carousel"
import { SectionHeading } from "@/components/landing/section-heading"
import type { SignupLinkSearch } from "@/components/landing/site-header"
import { formatRupiah } from "@/lib/currency"
import type { ServiceContent, ServiceIconKey } from "@/lib/landing-content"

export type ResolvedService = ServiceContent & {
  pricePerSession: number
  sessionDurationMinutes: number
}

const SERVICE_ICONS: Record<ServiceIconKey, LucideIcon> = {
  tk: PuzzleIcon,
  sd: BookOpenIcon,
  smp: GraduationCapIcon,
  sma: SchoolIcon,
  snbt: TargetIcon,
  default: BookOpenIcon,
}

export function ServicesSection({
  services,
  signupSearch,
}: {
  services: ResolvedService[]
  signupSearch?: SignupLinkSearch
}) {
  return (
    <section
      id="layanan"
      className="scroll-mt-20 border-y border-border bg-muted/30 py-20 md:py-28"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
          <SectionHeading
            eyebrow="Layanan Kami"
            title="Satu pendekatan personal untuk setiap tahap belajar."
            description="Pilih jenjang yang sesuai untuk anak. Setiap program mencakup pendampingan belajar 90 menit per sesi dengan biaya yang transparan."
          />
          <p className="shrink-0 text-sm text-muted-foreground md:pb-1">
            {services.length} pilihan program belajar
          </p>
        </div>

        <HorizontalCarousel
          ariaLabel="Pilihan program belajar"
          className="mt-10"
          centerWhenFits
          autoplay
          loop
          items={services}
          getKey={(service) => service.levelCode}
          itemClassName="w-full sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]"
          renderItem={(service) => {
            const Icon = SERVICE_ICONS[service.icon]
            return (
              <Card className="h-full gap-0 pt-0">
                <div className="relative h-40 overflow-hidden bg-primary/5 px-5 pt-5 dark:bg-chart-1/5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -bottom-5 text-8xl font-bold tracking-tighter text-primary/10 select-none dark:text-chart-1/10"
                  >
                    {service.levelCode}
                  </span>
                  <span className="relative flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                    <Icon className="size-5" />
                  </span>
                  <p className="absolute bottom-4 left-5 text-xs font-semibold tracking-wide text-primary uppercase dark:text-chart-1">
                    {service.stage}
                  </p>
                </div>

                <CardHeader className="gap-1.5 pt-5">
                  <CardTitle className="text-lg font-semibold">
                    {service.title}
                  </CardTitle>
                  <CardDescription className="min-h-15 leading-relaxed">
                    {service.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-auto gap-4">
                  <div className="border-t border-border pt-4">
                    <p className="text-xs text-muted-foreground">
                      Biaya mulai dari
                    </p>
                    <p className="mt-1 font-heading text-xl font-semibold tracking-tight text-foreground tabular-nums">
                      {formatRupiah(service.pricePerSession)}
                      <span className="text-sm font-normal text-muted-foreground">
                        /sesi
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {service.sessionDurationMinutes} menit per sesi
                    </p>
                  </div>

                  <Button
                    className="w-full"
                    render={
                      <Link to="/auth/signup" search={signupSearch ?? {}} />
                    }
                  >
                    Daftar Sekarang
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </CardContent>
              </Card>
            )
          }}
        />
      </div>
    </section>
  )
}
