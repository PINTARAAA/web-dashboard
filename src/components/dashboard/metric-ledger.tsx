import { cn } from "cn"

import { Card } from "@/components/ui/card"
import { formatRupiah } from "@/lib/currency"
import type { DashboardSummary } from "@/lib/dashboard"

type MetricItem = {
  key: string
  label: string
  value: string
  description?: string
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
      },
      {
        key: "registrationsNeedingOffer",
        label: "Perlu Penawaran Tutor",
        value: String(stats.registrationsNeedingOffer ?? 0),
        description: "Slot belum ditawarkan ke tutor",
      },
      {
        key: "pendingOffers",
        label: "Tawaran Menunggu Respons",
        value: String(stats.pendingOffers ?? 0),
        description: "Menunggu tutor menerima/menolak",
      },
      {
        key: "pendingAdminRequests",
        label: "Permohonan Menunggu Admin",
        value: String(stats.pendingAdminRequests ?? 0),
        description: "Perlu persetujuan admin",
      },
      {
        key: "todaySessionCount",
        label: "Jadwal Hari Ini",
        value: String(stats.todaySessionCount),
        description: "Sesi terjadwal hari ini",
      },
      {
        key: "unrecordedSessionCount",
        label: "Absensi Belum Diisi",
        value: String(stats.unrecordedSessionCount),
        description: "Sesi minggu ini belum dicatat",
      },
      {
        key: "pendingAttendanceVerification",
        label: "Verifikasi Absensi",
        value: String(stats.pendingAttendanceVerification ?? 0),
        description: "Menunggu verifikasi wali",
      },
      {
        key: "unpaidInvoices",
        label: "Tagihan Belum Dibayar",
        value: String(stats.unpaidInvoices?.count ?? 0),
        description:
          (stats.unpaidInvoices?.overdueCount ?? 0) > 0
            ? `${formatRupiah(stats.unpaidInvoices?.total ?? 0)} · ${stats.unpaidInvoices?.overdueCount ?? 0} jatuh tempo`
            : formatRupiah(stats.unpaidInvoices?.total ?? 0),
      },
      {
        key: "unpaidPayouts",
        label: "Honor Belum Dibayar",
        value: String(stats.unpaidPayouts?.count ?? 0),
        description: formatRupiah(stats.unpaidPayouts?.total ?? 0),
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
      },
      {
        key: "todaySessionCount",
        label: "Jadwal Hari Ini",
        value: String(stats.todaySessionCount),
        description: "Sesi mengajar hari ini",
      },
      {
        key: "unrecordedSessionCount",
        label: "Absensi Belum Diisi",
        value: String(stats.unrecordedSessionCount),
        description: "Sesi minggu ini belum dicatat",
      },
      {
        key: "pendingResponseRequests",
        label: "Permohonan Menunggu Respons",
        value: String(stats.pendingResponseRequests ?? 0),
        description: "Perubahan jadwal/cuti dari wali",
      },
      {
        key: "unpaidPayouts",
        label: "Honor Belum Dibayar",
        value: String(stats.unpaidPayouts?.count ?? 0),
        description: formatRupiah(stats.unpaidPayouts?.total ?? 0),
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
    },
    {
      key: "pendingAttendanceVerification",
      label: "Absensi Perlu Diverifikasi",
      value: String(stats.pendingAttendanceVerification ?? 0),
      description: "Konfirmasi kehadiran sesi",
    },
    {
      key: "pendingResponseRequests",
      label: "Permohonan Menunggu Respons",
      value: String(stats.pendingResponseRequests ?? 0),
      description: "Menunggu tanggapan Anda",
    },
    {
      key: "unpaidInvoices",
      label: "Tagihan Belum Dibayar",
      value: String(stats.unpaidInvoices?.count ?? 0),
      description:
        (stats.unpaidInvoices?.overdueCount ?? 0) > 0
          ? `${formatRupiah(stats.unpaidInvoices?.total ?? 0)} · ${stats.unpaidInvoices?.overdueCount ?? 0} jatuh tempo`
          : formatRupiah(stats.unpaidInvoices?.total ?? 0),
    }
  )
  return items
}

function LedgerCell({ metric }: { metric: MetricItem }) {
  return (
    <div className="relative flex min-w-0 flex-col items-start bg-card p-4">
      <span className="text-xs leading-snug font-medium text-muted-foreground">
        {metric.label}
      </span>
      <span className="mt-2.5 font-heading text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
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
