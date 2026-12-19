import { Link } from "@tanstack/react-router"
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ClockIcon,
  HomeIcon,
  SparklesIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type { SignupLinkSearch } from "@/components/landing/site-header"

const HERO_POINTS = [
  "Tutor datang ke rumah",
  "90 menit per sesi",
  "Biaya transparan",
]

export function HeroSection({
  isAuthenticated,
  signupSearch,
}: {
  isAuthenticated: boolean
  signupSearch?: SignupLinkSearch
}) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-primary/5 via-background to-background"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 -z-10 size-96 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-8 lg:py-28">
        <div className="flex max-w-2xl flex-col items-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary sm:text-sm dark:border-chart-1/20 dark:bg-chart-1/10 dark:text-chart-1">
            <SparklesIcon className="size-4" />
            Bimbingan Belajar TK–SMA & Intensif SNBT
          </p>

          <h1 className="mt-6 font-heading text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl">
            Teman Terbaik untuk Anak{" "}
            <span className="text-primary dark:text-chart-1">
              Menjelajah Ilmu
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            Pendampingan belajar yang personal, terjadwal, dan mudah dipantau
            dari TK hingga SMA, serta program Intensif SNBT. Bersama tutor yang
            tepat, setiap anak mendapat ruang untuk tumbuh percaya diri.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {isAuthenticated ? (
              <Button
                size="lg"
                className="h-11 px-5 text-sm"
                render={<Link to="/dashboard" />}
              >
                Buka Dashboard
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            ) : (
              <Button
                size="lg"
                className="h-11 px-5 text-sm"
                render={<Link to="/auth/signup" search={signupSearch ?? {}} />}
              >
                Daftar Sekarang
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            )}
            <a
              href="#layanan"
              className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground shadow-xs transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Lihat Layanan
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {HERO_POINTS.map((point) => (
              <li key={point} className="inline-flex items-center gap-2">
                <CheckCircle2Icon className="size-4 shrink-0 text-primary dark:text-chart-1" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:mx-0">
          <div
            aria-hidden="true"
            className="absolute -inset-3 -z-10 rounded-[2rem] bg-primary/10 blur-2xl"
          />
          <div className="relative overflow-hidden rounded-3xl bg-card p-2 shadow-xl ring-1 ring-foreground/10">
            <img
              src="/assets/images/auth-banner.jpg"
              alt="Anak belajar dengan fokus didampingi tutor"
              className="aspect-[4/3] w-full rounded-[1.25rem] object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-[1.25rem] ring-1 ring-white/15 ring-inset"
            />
          </div>

          <div className="absolute -top-4 -left-3 hidden items-center gap-3 rounded-xl border border-border bg-background/95 px-4 py-3 shadow-lg backdrop-blur sm:flex">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-chart-1/10 dark:text-chart-1">
              <HomeIcon className="size-4" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Les privat</p>
              <p className="text-sm font-semibold text-foreground">
                Tutor datang ke rumah
              </p>
            </div>
          </div>

          <div className="absolute -right-3 -bottom-4 hidden items-center gap-3 rounded-xl border border-border bg-background/95 px-4 py-3 shadow-lg backdrop-blur sm:flex">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-chart-1/10 dark:text-chart-1">
              <ClockIcon className="size-4" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Durasi belajar</p>
              <p className="text-sm font-semibold text-foreground">
                90 menit per sesi
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
