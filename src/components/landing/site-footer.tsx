import { AtSignIcon, MapPinIcon, MessageCircleIcon } from "lucide-react"

import { BRAND, NAV_ITEMS } from "@/lib/landing-content"
import type { PublicContact } from "@/lib/public-landing"

export function SiteFooter({
  contact,
  brandName,
  services,
}: {
  contact: PublicContact
  brandName: string
  services: Array<{ levelCode: string; title: string }>
}) {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.3fr] lg:gap-12">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/assets/images/logo.png"
                alt=""
                className="size-12 rounded-xl bg-white object-contain p-1 ring-1 ring-foreground/10"
              />
              <div>
                <p className="font-heading text-base font-semibold tracking-tight text-foreground">
                  {brandName}
                </p>
                <p className="text-xs text-muted-foreground">
                  Bimbingan Belajar TK–SMA & SNBT
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {BRAND.motto}. Pendampingan belajar privat yang personal,
              terjadwal, dan mudah dipantau.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Navigasi</h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="rounded-sm text-sm text-muted-foreground underline-offset-4 transition-colors outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Layanan</h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {services.map((service) => (
                <li key={service.levelCode}>
                  <a
                    href="#layanan"
                    className="rounded-sm text-sm text-muted-foreground underline-offset-4 transition-colors outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {service.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Kontak</h3>
            <ul className="mt-4 flex flex-col gap-4">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <MapPinIcon className="size-4" />
                </span>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {contact.address}
                </p>
              </li>
              <li>
                <a
                  href={contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary dark:group-hover:bg-chart-1/10 dark:group-hover:text-chart-1">
                    <MessageCircleIcon className="size-4" />
                  </span>
                  <span className="pt-1 text-sm font-medium text-foreground transition-colors group-hover:text-primary dark:group-hover:text-chart-1">
                    {contact.whatsappLabel}
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={contact.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary dark:group-hover:bg-chart-1/10 dark:group-hover:text-chart-1">
                    <AtSignIcon className="size-4" />
                  </span>
                  <span className="pt-1 text-sm font-medium text-foreground transition-colors group-hover:text-primary dark:group-hover:text-chart-1">
                    {contact.instagramLabel}
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {brandName}. Semua hak dilindungi.
          </p>
          <p>{BRAND.motto}</p>
        </div>
      </div>
    </footer>
  )
}
