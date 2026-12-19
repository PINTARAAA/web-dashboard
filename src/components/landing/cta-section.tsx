import { Link } from "@tanstack/react-router"
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { SignupLinkSearch } from "@/components/landing/site-header"
import type { PublicContact } from "@/lib/public-landing"

export function CtaSection({
  contact,
  isAuthenticated,
  signupSearch,
}: {
  contact: PublicContact
  isAuthenticated: boolean
  signupSearch?: SignupLinkSearch
}) {
  return (
    <section id="daftar" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground shadow-xl sm:px-12 md:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center">
            <p className="text-xs font-semibold tracking-widest text-primary-foreground/75 uppercase">
              Mulai Langkah Baru
            </p>
            <h2 className="mt-4 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl">
              Mari Belajar Bersama, Jelajahi Ilmu
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-pretty text-primary-foreground/85 sm:text-lg">
              Dampingi anak menemukan cara belajar yang tepat bersama tutor yang
              datang langsung ke rumah. Pendaftaran mudah, biaya jelas, dan
              setiap sesi tercatat.
            </p>

            {isAuthenticated ? (
              <Button
                variant="secondary"
                size="lg"
                className="mt-8 h-11 bg-primary-foreground px-5 text-sm text-primary hover:bg-primary-foreground/90"
                render={<Link to="/dashboard" />}
              >
                Buka Dashboard
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="lg"
                className="mt-8 h-11 bg-primary-foreground px-5 text-sm text-primary hover:bg-primary-foreground/90"
                render={<Link to="/auth/signup" search={signupSearch ?? {}} />}
              >
                Daftar Sekarang
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            )}

            <a
              href={contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary-foreground/85 underline-offset-4 transition-colors outline-none hover:text-primary-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary-foreground/60"
            >
              Butuh bantuan? Tanya via {contact.whatsappLabel}
              <ArrowUpRightIcon className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
