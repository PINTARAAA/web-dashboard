import { Link } from "@tanstack/react-router"
import {
  CalendarClockIcon,
  CalendarIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  ClipboardPlusIcon,
  FileClockIcon,
  HandCoinsIcon,
  ReceiptTextIcon,
  SendIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import type { DashboardRole } from "@/lib/dashboard"

const rowClassName =
  "group flex items-center justify-between gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-muted/50"

const labelClassName = "flex min-w-0 items-center gap-2.5"

const iconClassName =
  "size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"

const chevronClassName =
  "size-4 shrink-0 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5"

export function QuickActions({ role }: { role: DashboardRole }) {
  return (
    <Card size="sm" className="gap-0 overflow-hidden py-0">
      <div className="bg-muted px-4 py-3">
        <h2 className="font-heading text-sm font-medium">Aksi Cepat</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Akses cepat ke halaman yang sering dipakai.
        </p>
      </div>
      <div>
        {role === "ADMIN" ? (
          <>
            <Link
              to="/dashboard/registrations"
              search={{ workflowStatus: "PENDING_VERIFICATION" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <ClipboardCheckIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Verifikasi Pendaftaran
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/registrations"
              search={{ workflowStatus: "TUTOR_OFFERING" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <SendIcon className={iconClassName} />
                <span className="truncate font-medium">Penawaran Tutor</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/offers"
              search={{ status: "PENDING" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <FileClockIcon className={iconClassName} />
                <span className="truncate font-medium">Tawaran Les</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/lesson-requests"
              search={{ status: "PENDING_ADMIN" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <FileClockIcon className={iconClassName} />
                <span className="truncate font-medium">Permohonan</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link to="/dashboard/schedule" className={rowClassName}>
              <span className={labelClassName}>
                <CalendarClockIcon className={iconClassName} />
                <span className="truncate font-medium">Jadwal Les</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/sessions"
              search={{ verificationStatus: "PARENT_PENDING" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <ShieldCheckIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Verifikasi Absensi
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/invoices"
              search={{ status: "ISSUED" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <ReceiptTextIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Tagihan Belum Dibayar
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/payouts"
              search={{ status: "ISSUED" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <HandCoinsIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Honor Belum Dibayar
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
          </>
        ) : null}

        {role === "TUTOR" ? (
          <>
            <Link
              to="/dashboard/offers"
              search={{ status: "PENDING" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <SendIcon className={iconClassName} />
                <span className="truncate font-medium">Tawaran Saya</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link to="/dashboard/schedule" className={rowClassName}>
              <span className={labelClassName}>
                <CalendarClockIcon className={iconClassName} />
                <span className="truncate font-medium">Jadwal Les</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link to="/dashboard/sessions" className={rowClassName}>
              <span className={labelClassName}>
                <CalendarIcon className={iconClassName} />
                <span className="truncate font-medium">Sesi Les</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/lesson-requests"
              search={{ status: "PENDING_RESPONSE" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <FileClockIcon className={iconClassName} />
                <span className="truncate font-medium">Permohonan</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/payouts"
              search={{ status: "ISSUED" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <HandCoinsIcon className={iconClassName} />
                <span className="truncate font-medium">Honor Saya</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
          </>
        ) : null}

        {role === "PARENT" ? (
          <>
            <Link to="/dashboard/registrations/new" className={rowClassName}>
              <span className={labelClassName}>
                <ClipboardPlusIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Ajukan Pendaftaran
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/sessions"
              search={{ verificationStatus: "PARENT_PENDING" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <ShieldCheckIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Verifikasi Absensi
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/invoices"
              search={{ status: "ISSUED" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <ReceiptTextIcon className={iconClassName} />
                <span className="truncate font-medium">
                  Tagihan Belum Dibayar
                </span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link
              to="/dashboard/lesson-requests"
              search={{ status: "PENDING_RESPONSE" }}
              className={rowClassName}
            >
              <span className={labelClassName}>
                <FileClockIcon className={iconClassName} />
                <span className="truncate font-medium">Permohonan</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link to="/dashboard/schedule" className={rowClassName}>
              <span className={labelClassName}>
                <CalendarClockIcon className={iconClassName} />
                <span className="truncate font-medium">Jadwal Les</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
            <Link to="/dashboard/sessions" className={rowClassName}>
              <span className={labelClassName}>
                <CalendarIcon className={iconClassName} />
                <span className="truncate font-medium">Sesi Les</span>
              </span>
              <ChevronRightIcon className={chevronClassName} />
            </Link>
          </>
        ) : null}
      </div>
    </Card>
  )
}
