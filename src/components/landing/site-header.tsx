import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { DownloadIcon, MenuIcon } from "lucide-react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { BRAND, NAV_ITEMS } from "@/lib/landing-content"
import { usePwaInstall } from "@/lib/pwa-install"
import { cn } from "cn"

export type SignupLinkSearch = { ref?: string }

export function SiteHeader({
  isAuthenticated,
  signupSearch,
}: {
  isAuthenticated: boolean
  signupSearch?: SignupLinkSearch
}) {
  const [open, setOpen] = useState(false)
  const { canInstall, isIos, isStandalone, promptInstall } = usePwaInstall()
  const showInstall = !isStandalone && (canInstall || isIos)

  async function handleInstall() {
    if (canInstall) {
      await promptInstall()
      return
    }
    toast("Pasang aplikasi", {
      description:
        "Di Safari, ketuk tombol Bagikan lalu pilih Tambah ke Layar Utama.",
    })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="-ml-1 flex shrink-0 items-center gap-2.5 rounded-md px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src="/assets/images/logo.png"
            alt=""
            className="size-10 rounded-lg bg-white object-contain p-0.5 ring-1 ring-foreground/10"
          />
          <span className="font-heading text-base font-semibold tracking-tight text-foreground">
            {BRAND.shortName}
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="mx-auto hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          {showInstall ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleInstall()}
            >
              <DownloadIcon />
              Install
            </Button>
          ) : null}
          {isAuthenticated ? (
            <Button render={<Link to="/dashboard" />}>Buka Dashboard</Button>
          ) : (
            <>
              <Link
                to="/auth/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Masuk
              </Link>
              <Button
                render={<Link to="/auth/signup" search={signupSearch ?? {}} />}
              >
                Daftar Sekarang
              </Button>
            </>
          )}
        </div>

        <div className="ml-auto flex items-center md:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Buka menu navigasi"
                >
                  <MenuIcon />
                </Button>
              }
            />
            <SheetContent
              side="right"
              className="data-[side=right]:w-full data-[side=right]:sm:max-w-sm"
            >
              <SheetHeader className="border-b pr-12">
                <SheetTitle className="flex items-center gap-2.5">
                  <img
                    src="/assets/images/logo.png"
                    alt=""
                    className="size-9 rounded-lg bg-white object-contain p-0.5 ring-1 ring-foreground/10"
                  />
                  {BRAND.shortName}
                </SheetTitle>
                <SheetDescription>
                  Bimbingan belajar privat untuk anak TK hingga SMA dan Intensif
                  SNBT.
                </SheetDescription>
              </SheetHeader>

              <nav
                aria-label="Navigasi seluler"
                className="flex flex-1 flex-col gap-1 px-3"
              >
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    )}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <SheetFooter className="border-t">
                {showInstall ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setOpen(false)
                      void handleInstall()
                    }}
                  >
                    <DownloadIcon />
                    Install Aplikasi
                  </Button>
                ) : null}
                {isAuthenticated ? (
                  <Button
                    render={
                      <Link to="/dashboard" onClick={() => setOpen(false)} />
                    }
                  >
                    Buka Dashboard
                  </Button>
                ) : (
                  <>
                    <Button
                      render={
                        <Link
                          to="/auth/signup"
                          search={signupSearch ?? {}}
                          onClick={() => setOpen(false)}
                        />
                      }
                    >
                      Daftar Sekarang
                    </Button>
                    <Button
                      variant="outline"
                      render={
                        <Link to="/auth/login" onClick={() => setOpen(false)} />
                      }
                    >
                      Masuk
                    </Button>
                  </>
                )}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
