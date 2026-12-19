import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { AboutSection } from "@/components/landing/about-section"
import { CtaSection } from "@/components/landing/cta-section"
import { FaqSection } from "@/components/landing/faq-section"
import { HeroSection } from "@/components/landing/hero-section"
import { ServicesSection } from "@/components/landing/services-section"
import { SiteFooter } from "@/components/landing/site-footer"
import { SiteHeader } from "@/components/landing/site-header"
import { StatsSection } from "@/components/landing/stats-section"
import { TutorsSection } from "@/components/landing/tutors-section"
import {
  BRAND,
  FALLBACK_CONTACT,
  FALLBACK_SERVICES,
  resolveServiceMeta,
} from "@/lib/landing-content"
import { publicLandingQuery } from "@/lib/public-landing"
import { sessionQuery } from "@/lib/queries"
import { landingSearchSchema } from "@/lib/search"

export const Route = createFileRoute("/")({
  validateSearch: landingSearchSchema,
  component: LandingPage,
})

function LandingPage() {
  const { ref } = Route.useSearch()
  const { data: session } = useQuery(sessionQuery)
  const {
    data: landing,
    isPending: isLandingPending,
    isError: isLandingError,
  } = useQuery(publicLandingQuery)

  const isAuthenticated = Boolean(session?.user)
  const signupSearch = ref ? { ref } : undefined
  const contact = landing?.brand.contact ?? FALLBACK_CONTACT
  const brandName = landing?.brand.name ?? BRAND.legalName

  const remoteServices = landing?.services ?? []
  const services = (
    remoteServices.length > 0 ? remoteServices : FALLBACK_SERVICES
  ).map((service) => {
    const meta = resolveServiceMeta(
      service.levelCode,
      service.levelName,
      service.sessionDurationMinutes
    )
    return {
      ...meta,
      description: service.description ?? meta.description,
      thumbnailUrl: service.thumbnailUrl ?? null,
      levelCode: service.levelCode,
      pricePerSession: service.pricePerSession,
      sessionDurationMinutes: service.sessionDurationMinutes,
    }
  })

  return (
    <div className="min-h-svh overflow-x-clip bg-background">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:ring-1 focus:ring-border"
      >
        Lewati ke konten
      </a>

      <SiteHeader
        isAuthenticated={isAuthenticated}
        signupSearch={signupSearch}
      />

      <main id="konten">
        <HeroSection
          isAuthenticated={isAuthenticated}
          signupSearch={signupSearch}
        />
        <StatsSection stats={landing?.stats} isLoading={isLandingPending} />
        <AboutSection />
        <ServicesSection services={services} signupSearch={signupSearch} />
        <TutorsSection
          tutors={landing?.tutors ?? []}
          isLoading={isLandingPending}
          isError={isLandingError}
        />
        <FaqSection />
        <CtaSection
          contact={contact}
          isAuthenticated={isAuthenticated}
          signupSearch={signupSearch}
        />
      </main>

      <SiteFooter contact={contact} brandName={brandName} services={services} />
    </div>
  )
}
