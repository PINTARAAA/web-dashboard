import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import {
  ArrowRightIcon,
  BellRingIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileClockIcon,
  FilterIcon,
  HandCoinsIcon,
  ReceiptTextIcon,
  SendIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatRupiah } from "@/lib/currency"
import type {
  DashboardQueueCategory,
  DashboardRole,
  DashboardSummary,
} from "@/lib/dashboard"
import { lessonRequestTypeLabels } from "@/lib/lesson-requests"

const dayLabels: Record<number, string> = {
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
  7: "Minggu",
}

function dayLabel(dayOfWeek: number): string {
  return dayLabels[dayOfWeek] ?? `Hari ${dayOfWeek}`
}

function formatDateShort(dateTime: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateTime)
    ? new Date(`${dateTime}T00:00:00`)
    : new Date(dateTime)
  if (Number.isNaN(date.getTime())) return "-"
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(date)
}

const rowClassName =
  "flex items-start gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/50"

const viewAllClassName =
  "inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"

type Section = {
  key: string
  category: Exclude<DashboardQueueCategory, "all">
  title: string
  count: number
  icon: ReactNode
  viewAll?: ReactNode
  items: ReactNode[]
}

const categoryLabels: Record<DashboardQueueCategory, string> = {
  all: "Semua Antrean",
  registrations: "Pendaftaran",
  offers: "Penawaran",
  attendance: "Absensi",
  requests: "Permohonan",
  finance: "Keuangan",
}

const roleCategories: Record<
  DashboardRole,
  Exclude<DashboardQueueCategory, "all">[]
> = {
  ADMIN: ["registrations", "offers", "attendance", "requests", "finance"],
  TUTOR: ["offers", "attendance", "requests", "finance"],
  PARENT: ["attendance", "requests", "finance"],
}

function buildSections(summary: DashboardSummary): Section[] {
  const { role, urgent, today } = summary
  const sections: Section[] = []

  if (role === "ADMIN") {
    if (urgent.registrationsPendingVerification.length > 0) {
      sections.push({
        key: "registrationsPendingVerification",
        category: "registrations",
        title: "Verifikasi Pendaftaran",
        count: summary.stats.registrationsPendingVerification ?? 0,
        icon: <ClipboardCheckIcon />,
        viewAll: (
          <Link
            to="/dashboard/registrations"
            search={{ workflowStatus: "PENDING_VERIFICATION" }}
            className={viewAllClassName}
          >
            Lihat semua <ArrowRightIcon className="size-3" />
          </Link>
        ),
        items: urgent.registrationsPendingVerification.map((item) => (
          <Link
            key={item.id}
            to="/dashboard/registrations/$registrationId"
            params={{ registrationId: item.id }}
            className={rowClassName}
          >
            <div className="min-w-0 flex-1">
              <IdentityCell
                name={item.studentName}
                avatarUrl={item.studentAvatarUrl}
                nameClassName="font-medium"
                subtitle={
                  <span className="inline-flex items-center gap-1.5">
                    <InlineIdentity
                      name={item.parentName}
                      avatarUrl={item.parentAvatarUrl}
                    />
                    <span>· {item.gradeName}</span>
                  </span>
                }
              />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge variant="destructive">Menunggu</Badge>
              <span className="text-xs text-muted-foreground">
                {formatDateShort(item.submittedAt)}
              </span>
            </div>
          </Link>
        )),
      })
    }

    if (urgent.registrationsNeedingOffer.length > 0) {
      sections.push({
        key: "registrationsNeedingOffer",
        category: "offers",
        title: "Perlu Penawaran Tutor",
        count: summary.stats.registrationsNeedingOffer ?? 0,
        icon: <SendIcon />,
        viewAll: (
          <Link
            to="/dashboard/registrations"
            search={{ workflowStatus: "TUTOR_OFFERING" }}
            className={viewAllClassName}
          >
            Lihat semua <ArrowRightIcon className="size-3" />
          </Link>
        ),
        items: urgent.registrationsNeedingOffer.map((item) => (
          <Link
            key={item.id}
            to="/dashboard/registrations/$registrationId/matching"
            params={{ registrationId: item.id }}
            className={rowClassName}
          >
            <div className="min-w-0 flex-1">
              <IdentityCell
                name={item.studentName}
                avatarUrl={item.studentAvatarUrl}
                nameClassName="font-medium"
                subtitle={
                  <span className="inline-flex items-center gap-1.5">
                    <InlineIdentity
                      name={item.parentName}
                      avatarUrl={item.parentAvatarUrl}
                    />
                    <span>· {item.gradeName}</span>
                  </span>
                }
              />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge variant="secondary">
                {item.unofferedSlotCount} slot
              </Badge>
              <span className="text-xs text-muted-foreground">
                Perlu penawaran
              </span>
            </div>
          </Link>
        )),
      })
    }

    if (urgent.pendingOffers.length > 0) {
      sections.push({
        key: "pendingOffers",
        category: "offers",
        title: "Tawaran Menunggu Respons",
        count: summary.stats.pendingOffers ?? 0,
        icon: <SendIcon />,
        viewAll: (
          <Link
            to="/dashboard/offers"
            search={{ status: "PENDING" }}
            className={viewAllClassName}
          >
            Lihat semua <ArrowRightIcon className="size-3" />
          </Link>
        ),
        items: urgent.pendingOffers.map((item) => (
          <Link
            key={item.id}
            to="/dashboard/offers/$offerId"
            params={{ offerId: item.id }}
            className={rowClassName}
          >
            <div className="min-w-0 flex-1">
              <IdentityCell
                name={item.studentName}
                avatarUrl={item.studentAvatarUrl}
                nameClassName="font-medium"
                subtitle={
                  <span className="inline-flex items-center gap-1.5">
                    <InlineIdentity
                      name={item.tutorName}
                      avatarUrl={item.tutorAvatarUrl}
                    />
                    <span>
                      · {dayLabel(item.dayOfWeek)} {item.startTime}–
                      {item.endTime}
                    </span>
                  </span>
                }
              />
            </div>
            <Badge variant="secondary">Menunggu</Badge>
          </Link>
        )),
      })
    }

    if (urgent.pendingAdminRequests.length > 0) {
      sections.push({
        key: "pendingAdminRequests",
        category: "requests",
        title: "Permohonan Menunggu Admin",
        count: summary.stats.pendingAdminRequests ?? 0,
        icon: <FileClockIcon />,
        viewAll: (
          <Link
            to="/dashboard/lesson-requests"
            search={{ status: "PENDING_ADMIN" }}
            className={viewAllClassName}
          >
            Lihat semua <ArrowRightIcon className="size-3" />
          </Link>
        ),
        items: urgent.pendingAdminRequests.map((item) => (
          <Link
            key={item.id}
            to="/dashboard/lesson-requests/$requestId"
            params={{ requestId: item.id }}
            className={rowClassName}
          >
            <div className="min-w-0 flex-1">
              <IdentityCell
                name={item.studentName}
                avatarUrl={item.studentAvatarUrl}
                nameClassName="font-medium"
                subtitle={
                  <span className="inline-flex items-center gap-1.5">
                    <span>{lessonRequestTypeLabels[item.type]} ·</span>
                    <InlineIdentity
                      name={item.tutorName}
                      avatarUrl={item.tutorAvatarUrl}
                    />
                  </span>
                }
              />
            </div>
            <Badge variant="secondary">Menunggu admin</Badge>
          </Link>
        )),
      })
    }
  }

  if (role === "TUTOR" && urgent.pendingOffers.length > 0) {
    sections.push({
      key: "pendingOffers",
      category: "offers",
      title: "Tawaran Les Aktif",
      count: summary.stats.pendingOffers ?? 0,
      icon: <SendIcon />,
      viewAll: (
        <Link
          to="/dashboard/offers"
          search={{ status: "PENDING" }}
          className={viewAllClassName}
        >
          Lihat semua <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.pendingOffers.map((item) => (
        <Link
          key={item.id}
          to="/dashboard/offers/$offerId"
          params={{ offerId: item.id }}
          className={rowClassName}
        >
          <div className="min-w-0 flex-1">
            <IdentityCell
              name={item.studentName}
              avatarUrl={item.studentAvatarUrl}
              nameClassName="font-medium"
              subtitle={`${dayLabel(item.dayOfWeek)} ${item.startTime}–${item.endTime}`}
            />
          </div>
          <Badge variant="destructive">Menunggu respons</Badge>
        </Link>
      )),
    })
  }

  if (
    (role === "ADMIN" || role === "TUTOR") &&
    urgent.unrecordedSessions.length > 0
  ) {
    sections.push({
      key: "unrecordedSessions",
      category: "attendance",
      title: "Absensi Belum Diisi",
      count: summary.stats.unrecordedSessionCount,
      icon: <ClipboardListIcon />,
      viewAll: (
        <Link to="/dashboard/schedule" className={viewAllClassName}>
          Lihat jadwal <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.unrecordedSessions.map((item) => (
        <Link
          key={`${item.scheduleSlotId}:${item.sessionDate}`}
          to="/dashboard/schedule/$scheduleSlotId"
          params={{ scheduleSlotId: item.scheduleSlotId }}
          className={rowClassName}
        >
          <div className="min-w-0 flex-1">
            <IdentityCell
              name={item.studentName}
              avatarUrl={item.studentAvatarUrl}
              nameClassName="font-medium"
              subtitle={
                <span className="inline-flex items-center gap-1.5">
                  <span>
                    {formatDateShort(item.sessionDate)} · {item.startTime}–
                    {item.endTime} ·
                  </span>
                  <InlineIdentity
                    name={item.tutorName}
                    avatarUrl={item.tutorAvatarUrl}
                  />
                </span>
              }
            />
            {item.subjectNames.length > 0 ? (
              <p className="truncate text-xs text-muted-foreground">
                {item.subjectNames.join(", ")}
              </p>
            ) : null}
          </div>
          <Badge variant="destructive">Belum absensi</Badge>
        </Link>
      )),
    })
  }

  if (
    role !== "TUTOR" &&
    urgent.pendingVerificationSessions.length > 0
  ) {
    sections.push({
      key: "pendingVerificationSessions",
      category: "attendance",
      title: "Verifikasi Absensi",
      count: summary.stats.pendingAttendanceVerification ?? 0,
      icon: <ShieldCheckIcon />,
      viewAll: (
        <Link
          to="/dashboard/sessions"
          search={{ verificationStatus: "PARENT_PENDING" }}
          className={viewAllClassName}
        >
          Lihat semua <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.pendingVerificationSessions.map((item) => (
        <Link
          key={item.id}
          to="/dashboard/sessions/$sessionId"
          params={{ sessionId: item.id }}
          className={rowClassName}
        >
          <div className="min-w-0 flex-1">
            <IdentityCell
              name={item.studentName}
              avatarUrl={item.studentAvatarUrl}
              nameClassName="font-medium"
              subtitle={
                <span className="inline-flex items-center gap-1.5">
                  <span>
                    {formatDateShort(item.sessionDate)} · {item.startTime}–
                    {item.endTime ?? "-"} ·
                  </span>
                  <InlineIdentity
                    name={item.tutorName}
                    avatarUrl={item.tutorAvatarUrl}
                  />
                </span>
              }
            />
          </div>
          <Badge variant="secondary">Menunggu verifikasi</Badge>
        </Link>
      )),
    })
  }

  if (
    (role === "ADMIN" || role === "TUTOR") &&
    urgent.pendingResponseRequests.length > 0
  ) {
    sections.push({
      key: "pendingResponseRequests",
      category: "requests",
      title: "Permohonan Menunggu Respons",
      count: summary.stats.pendingResponseRequests ?? 0,
      icon: <FileClockIcon />,
      viewAll: (
        <Link
          to="/dashboard/lesson-requests"
          search={{ status: "PENDING_RESPONSE" }}
          className={viewAllClassName}
        >
          Lihat semua <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.pendingResponseRequests.map((item) => (
        <Link
          key={item.id}
          to="/dashboard/lesson-requests/$requestId"
          params={{ requestId: item.id }}
          className={rowClassName}
        >
          <div className="min-w-0 flex-1">
            <IdentityCell
              name={item.studentName}
              avatarUrl={item.studentAvatarUrl}
              nameClassName="font-medium"
              subtitle={
                <span className="inline-flex items-center gap-1.5">
                  <span>{lessonRequestTypeLabels[item.type]} ·</span>
                  <InlineIdentity
                    name={item.tutorName}
                    avatarUrl={item.tutorAvatarUrl}
                  />
                </span>
              }
            />
          </div>
          <Badge variant="secondary">Menunggu respons</Badge>
        </Link>
      )),
    })
  }

  if (role === "PARENT" && urgent.pendingResponseRequests.length > 0) {
    sections.push({
      key: "pendingResponseRequests",
      category: "requests",
      title: "Permohonan Menunggu Respons",
      count: summary.stats.pendingResponseRequests ?? 0,
      icon: <FileClockIcon />,
      viewAll: (
        <Link
          to="/dashboard/lesson-requests"
          search={{ status: "PENDING_RESPONSE" }}
          className={viewAllClassName}
        >
          Lihat semua <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.pendingResponseRequests.map((item) => (
        <Link
          key={item.id}
          to="/dashboard/lesson-requests/$requestId"
          params={{ requestId: item.id }}
          className={rowClassName}
        >
          <div className="min-w-0 flex-1">
            <IdentityCell
              name={item.studentName}
              avatarUrl={item.studentAvatarUrl}
              nameClassName="font-medium"
              subtitle={
                <span className="inline-flex items-center gap-1.5">
                  <span>{lessonRequestTypeLabels[item.type]} ·</span>
                  <InlineIdentity
                    name={item.tutorName}
                    avatarUrl={item.tutorAvatarUrl}
                  />
                </span>
              }
            />
          </div>
          <Badge variant="secondary">Menunggu respons</Badge>
        </Link>
      )),
    })
  }

  if (role !== "TUTOR" && urgent.unpaidInvoices.length > 0) {
    sections.push({
      key: "unpaidInvoices",
      category: "finance",
      title: "Tagihan Belum Dibayar",
      count: summary.stats.unpaidInvoices?.count ?? 0,
      icon: <ReceiptTextIcon />,
      viewAll: (
        <Link
          to="/dashboard/invoices"
          search={{ status: "ISSUED" }}
          className={viewAllClassName}
        >
          Lihat semua <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.unpaidInvoices.map((item) => {
        const overdue = item.dueDate < today
        return (
          <Link
            key={item.id}
            to="/dashboard/invoices/$invoiceId"
            params={{ invoiceId: item.id }}
            className={rowClassName}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item.invoiceNumber}</p>
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <InlineIdentity
                  name={item.parentName}
                  avatarUrl={item.parentAvatarUrl}
                />
                <span className="truncate">
                  · {item.period} · jatuh tempo {formatDateShort(item.dueDate)}
                </span>
              </span>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-sm font-medium">
                {formatRupiah(item.total)}
              </span>
              <Badge variant={overdue ? "destructive" : "secondary"}>
                {overdue ? "Jatuh tempo" : "Belum bayar"}
              </Badge>
            </div>
          </Link>
        )
      }),
    })
  }

  if (role !== "PARENT" && urgent.unpaidPayouts.length > 0) {
    sections.push({
      key: "unpaidPayouts",
      category: "finance",
      title: "Honor Belum Dibayar",
      count: summary.stats.unpaidPayouts?.count ?? 0,
      icon: <HandCoinsIcon />,
      viewAll: (
        <Link
          to="/dashboard/payouts"
          search={{ status: "ISSUED" }}
          className={viewAllClassName}
        >
          Lihat semua <ArrowRightIcon className="size-3" />
        </Link>
      ),
      items: urgent.unpaidPayouts.map((item) => (
        <Link
          key={item.id}
          to="/dashboard/payouts/$payoutId"
          params={{ payoutId: item.id }}
          className={rowClassName}
        >
          <div className="min-w-0 flex-1">
            <IdentityCell
              name={item.tutorName}
              avatarUrl={item.tutorAvatarUrl}
              nameClassName="font-medium"
              subtitle={`Periode ${item.period}`}
            />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-sm font-medium">
              {formatRupiah(item.total)}
            </span>
            <Badge variant="secondary">Belum dibayar</Badge>
          </div>
        </Link>
      )),
    })
  }

  return sections
}

export function UrgentActions({
  summary,
  category,
  onCategoryChange,
}: {
  summary: DashboardSummary
  category: DashboardQueueCategory
  onCategoryChange: (category: DashboardQueueCategory) => void
}) {
  const sections = buildSections(summary)

  if (sections.length === 0) {
    return (
      <Card>
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <BellRingIcon className="size-5" />
          </div>
          <p className="font-medium">Tidak ada aksi mendesak</p>
          <p className="text-sm text-muted-foreground">
            Semua tugas Anda sudah tertangani.
          </p>
        </div>
      </Card>
    )
  }

  const categories = roleCategories[summary.role]
  const tabItems: {
    value: DashboardQueueCategory
    label: string
    count: number
  }[] = [
    {
      value: "all",
      label: categoryLabels.all,
      count: sections.reduce((total, section) => total + section.count, 0),
    },
    ...categories.map((item) => ({
      value: item,
      label: categoryLabels[item],
      count: sections
        .filter((section) => section.category === item)
        .reduce((total, section) => total + section.count, 0),
    })),
  ]

  const visibleSections =
    category === "all"
      ? sections
      : sections.filter((section) => section.category === category)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="hidden md:block">
          <Tabs
            value={category}
            onValueChange={(value) =>
              onCategoryChange(value as DashboardQueueCategory)
            }
          >
            <TabsList aria-label="Filter antrean">
              {tabItems.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  <span>{tab.label}</span>
                  <Badge
                    variant="outline"
                    className="h-5 min-w-5 justify-center px-1.5 tabular-nums"
                  >
                    {tab.count}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <div className="md:hidden">
          <Select
            items={Object.fromEntries(
              tabItems.map((tab) => [
                tab.value,
                `${tab.label} (${tab.count})`,
              ])
            )}
            value={category}
            onValueChange={(value) => {
              if (value !== null) {
                onCategoryChange(value as DashboardQueueCategory)
              }
            }}
          >
            <SelectTrigger aria-label="Filter antrean" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {tabItems.map((tab) => (
                  <SelectItem key={tab.value} value={tab.value}>
                    {tab.label} ({tab.count})
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <span className="hidden shrink-0 items-center gap-1 text-xs text-muted-foreground md:inline-flex">
          <FilterIcon className="size-3" /> Prioritas operasional
        </span>
      </div>

      {visibleSections.length === 0 ? (
        <Card>
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Tidak ada antrean pada kategori ini.
          </div>
        </Card>
      ) : (
        visibleSections.map((section) => (
          <Card
            key={section.key}
            size="sm"
            className="gap-0 overflow-hidden py-0"
          >
            <div className="flex items-center justify-between gap-3 bg-muted px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 text-muted-foreground [&_svg]:size-4">
                  {section.icon}
                </span>
                <h2 className="truncate font-heading text-sm font-medium">
                  {section.title}
                </h2>
                <Badge variant="outline">{section.count}</Badge>
              </div>
              {section.viewAll ? (
                <div className="shrink-0">{section.viewAll}</div>
              ) : null}
            </div>
            <div>{section.items}</div>
          </Card>
        ))
      )}
    </div>
  )
}
