import { cn } from "cn"

import { Card } from "@/components/ui/card"
import { formatRupiah } from "@/lib/currency"
import type { DashboardSummary } from "@/lib/dashboard"

type StatTone = "default" | "warning" | "destructive" | "success"

type MetricItem = {
  key: string
  label: string
  value: string
  description?: string
  tone?: StatTone
  active: boolean
}

const accentClasses: Record<StatTone, string> = {
  default: "",
  warning: "bg-amber-500",
  destructive: "bg-destructive",
  success: "bg-emerald-500",
}

const valueToneClasses: Record<StatTone, string> = {
  default: "text-foreground",
  warning: "text-foreground",
  destructive: "text-destructive",
  success: "text-foreground",
}

function buildMetrics(summary: DashboardSummary): MetricItem[] {
  const { role, stats } = summary
  const items: MetricItem[] = []

  if (role === "ADMIN") {
    items.push(
      {
        key: "registrationsPendingVerification",
        label: "Pendaftaran Menunggu Verifikasi",
        value: String(stats.registrationsPendingVerification ?? 0),
        description: "Perlu diverifikasi admin",
        tone:
          (stats.registrationsPendingVerification ?? 0) > 0
            ? "warning"
            : "default",
        active: (stats.registrationsPendingVerification ?? 0) > 0,
      },
      {
        key: "registrationsNeedingOffer",
        label: "Perlu Penawaran Tutor",
        value: String(stats.registrationsNeedingOffer ?? 0),
        description: "Slot belum ditawarkan ke tutor",
        tone:
          (stats.registrationsNeedingOffer ?? 0) > 0 ? "warning" : "default",
        active: (stats.registrationsNeedingOffer ?? 0) > 0,
      },
      {
        key: "pendingOffers",
        label: "Tawaran Menunggu Respons",
        value: String(stats.pendingOffers ?? 0),
        description: "Menunggu tutor menerima/menolak",
        tone: (stats.pendingOffers ?? 0) > 0 ? "warning" : "default",
        active: (stats.pendingOffers ?? 0) > 0,
      },
      {
        key: "pendingAdminRequests",
        label: "Permohonan Menunggu Admin",
        value: String(stats.pendingAdminRequests ?? 0),
        description: "Perlu persetujuan admin",
        tone: (stats.pendingAdminRequests ?? 0) > 0 ? "warning" : "default",
        active: (stats.pendingAdminRequests ?? 0) > 0,
      },
      {
        key: "todaySessionCount",
        label: "Jadwal Hari Ini",
        value: String(stats.todaySessionCount),
        description: "Sesi terjadwal hari ini",
        active: false,
      },
      {
        key: "unrecordedSessionCount",
        label: "Absensi Belum Diisi",
        value: String(stats.unrecordedSessionCount),
        description: "Sesi minggu ini belum dicatat",
        tone: stats.unrecordedSessionCount > 0 ? "destructive" : "success",
        active: stats.unrecordedSessionCount > 0,
      },
      {
        key: "pendingAttendanceVerification",
        label: "Verifikasi Absensi",
        value: String(stats.pendingAttendanceVerification ?? 0),
        description: "Menunggu verifikasi wali",
        tone:
          (stats.pendingAttendanceVerification ?? 0) > 0
            ? "warning"
            : "default",
        active: (stats.pendingAttendanceVerification ?? 0) > 0,
      },
      {
        key: "unpaidInvoices",
        label: "Tagihan Belum Dibayar",
        value: String(stats.unpaidInvoices?.count ?? 0),
        description:
          (stats.unpaidInvoices?.overdueCount ?? 0) > 0
            ? `${formatRupiah(stats.unpaidInvoices?.total ?? 0)} · ${stats.unpaidInvoices?.overdueCount ?? 0} jatuh tempo`
            : formatRupiah(stats.unpaidInvoices?.total ?? 0),
        tone:
          (stats.unpaidInvoices?.overdueCount ?? 0) > 0
            ? "destructive"
            : (stats.unpaidInvoices?.count ?? 0) > 0
              ? "warning"
              : "success",
        active:
          (stats.unpaidInvoices?.overdueCount ?? 0) > 0 ||
          (stats.unpaidInvoices?.count ?? 0) > 0,
      },
      {
        key: "unpaidPayouts",
        label: "Honor Belum Dibayar",
        value: String(stats.unpaidPayouts?.count ?? 0),
        description: formatRupiah(stats.unpaidPayouts?.total ?? 0),
        tone: (stats.unpaidPayouts?.count ?? 0) > 0 ? "warning" : "success",
        active: (stats.unpaidPayouts?.count ?? 0) > 0,
      }
    )
    return items
  }

  if (role === "TUTOR") {
    items.push(
      {
        key: "pendingOffers",
        label: "Tawaran Les Aktif",
        value: String(stats.pendingOffers ?? 0),
        description: "Menunggu respons Anda",
        tone: (stats.pendingOffers ?? 0) > 0 ? "warning" : "default",
        active: (stats.pendingOffers ?? 0) > 0,
      },
      {
        key: "todaySessionCount",
        label: "Jadwal Hari Ini",
        value: String(stats.todaySessionCount),
        description: "Sesi mengajar hari ini",
        active: false,
      },
      {
        key: "unrecordedSessionCount",
        label: "Absensi Belum Diisi",
        value: String(stats.unrecordedSessionCount),
        description: "Sesi minggu ini belum dicatat",
        tone: stats.unrecordedSessionCount > 0 ? "destructive" : "success",
        active: stats.unrecordedSessionCount > 0,
      },
      {
        key: "pendingResponseRequests",
        label: "Permohonan Menunggu Respons",
        value: String(stats.pendingResponseRequests ?? 0),
        description: "Perubahan jadwal/cuti dari wali",
        tone: (stats.pendingResponseRequests ?? 0) > 0 ? "warning" : "default",
        active: (stats.pendingResponseRequests ?? 0) > 0,
      },
      {
        key: "unpaidPayouts",
        label: "Honor Belum Dibayar",
        value: String(stats.unpaidPayouts?.count ?? 0),
        description: formatRupiah(stats.unpaidPayouts?.total ?? 0),
        tone: (stats.unpaidPayouts?.count ?? 0) > 0 ? "warning" : "success",
        active: (stats.unpaidPayouts?.count ?? 0) > 0,
      }
    )
    return items
  }

  items.push(
    {
      key: "todaySessionCount",
      label: "Jadwal Hari Ini",
      value: String(stats.todaySessionCount),
      description: "Sesi les anak hari ini",
      active: false,
    },
    {
      key: "pendingAttendanceVerification",
      label: "Absensi Perlu Diverifikasi",
      value: String(stats.pendingAttendanceVerification ?? 0),
      description: "Konfirmasi kehadiran sesi",
      tone:
        (stats.pendingAttendanceVerification ?? 0) > 0 ? "warning" : "default",
      active: (stats.pendingAttendanceVerification ?? 0) > 0,
    },
    {
      key: "pendingResponseRequests",
      label: "Permohonan Menunggu Respons",
      value: String(stats.pendingResponseRequests ?? 0),
      description: "Menunggu tanggapan Anda",
      tone: (stats.pendingResponseRequests ?? 0) > 0 ? "warning" : "default",
      active: (stats.pendingResponseRequests ?? 0) > 0,
    },
    {
      key: "unpaidInvoices",
      label: "Tagihan Belum Dibayar",
      value: String(stats.unpaidInvoices?.count ?? 0),
      description:
        (stats.unpaidInvoices?.overdueCount ?? 0) > 0
          ? `${formatRupiah(stats.unpaidInvoices?.total ?? 0)} · ${stats.unpaidInvoices?.overdueCount ?? 0} jatuh tempo`
          : formatRupiah(stats.unpaidInvoices?.total ?? 0),
      tone:
        (stats.unpaidInvoices?.overdueCount ?? 0) > 0
          ? "destructive"
          : (stats.unpaidInvoices?.count ?? 0) > 0
            ? "warning"
            : "success",
      active:
        (stats.unpaidInvoices?.overdueCount ?? 0) > 0 ||
        (stats.unpaidInvoices?.count ?? 0) > 0,
    }
  )
  return items
}

function LedgerCell({ metric }: { metric: MetricItem }) {
  const tone = metric.tone ?? "default"
  const showAccent = metric.active && tone !== "default"

  return (
    <div className="relative flex min-w-0 flex-col items-start bg-card p-4">
      {showAccent ? (
        <span
          aria-hidden
          className={cn("absolute inset-x-0 top-0 h-0.5", accentClasses[tone])}
        />
      ) : null}
      <span className="text-xs leading-snug font-medium text-muted-foreground">
        {metric.label}
      </span>
      <span
        className={cn(
          "mt-2.5 font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums",
          metric.active ? valueToneClasses[tone] : "text-foreground"
        )}
      >
        {metric.value}
      </span>
      <span className="mt-2 line-clamp-2 text-xs text-muted-foreground">
        {metric.description}
      </span>
    </div>
  )
}

export function MetricLedger({ summary }: { summary: DashboardSummary }) {
  const metrics = buildMetrics(summary)
  const isAdmin = summary.role === "ADMIN"
  const firstTier = isAdmin ? metrics.slice(0, 5) : metrics
  const secondTier = isAdmin ? metrics.slice(5) : []

  const gridTier = (
    items: MetricItem[],
    second = false
  ) => (
    <div
      className={cn(
        "grid grid-cols-1 gap-px bg-border",
        (summary.role === "PARENT" || (isAdmin && second))
          ? "sm:grid-cols-2 lg:grid-cols-4"
          : "sm:grid-cols-2 lg:grid-cols-5"
      )}
    >
      {items.map((metric) => (
        <LedgerCell key={metric.key} metric={metric} />
      ))}
    </div>
  )

  return (
    <Card size="sm" className="gap-0 overflow-hidden py-0">
      {gridTier(firstTier)}
      {secondTier.length > 0 ? (
        <div className="border-t">{gridTier(secondTier, true)}</div>
      ) : null}
    </Card>
  )
}
