import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import { Link } from "@tanstack/react-router"
import { CalendarClockIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type {
  DashboardSessionStatus,
  DashboardTodaySession,
} from "@/lib/dashboard"

const statusLabels: Record<DashboardSessionStatus, string> = {
  SCHEDULED: "Terjadwal",
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  COMPLETED: "Terlaksana",
  ABSENT: "Tidak Hadir",
  CANCELLED: "Dibatalkan",
}

function SessionItem({ item }: { item: DashboardTodaySession }) {
  const content = (
    <>
      <div className="flex w-24 shrink-0 flex-col text-sm">
        <span className="font-medium tabular-nums">{item.startTime}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          s.d. {item.endTime}
        </span>
      </div>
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
              {item.subjectNames.length > 0 ? (
                <span>· {item.subjectNames.join(", ")}</span>
              ) : null}
            </span>
          }
        />
      </div>
      <Badge
        variant={
          item.sessionStatus === "PENDING_VERIFICATION"
            ? "secondary"
            : item.sessionId
              ? "outline"
              : "destructive"
        }
      >
        {item.sessionStatus
          ? statusLabels[item.sessionStatus]
          : "Belum absensi"}
      </Badge>
    </>
  )

  const className =
    "flex items-start gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/50"

  if (item.sessionId) {
    return (
      <Link
        to="/dashboard/sessions/$sessionId"
        params={{ sessionId: item.sessionId }}
        className={className}
      >
        {content}
      </Link>
    )
  }

  return (
    <Link
      to="/dashboard/schedule/$scheduleSlotId"
      params={{ scheduleSlotId: item.scheduleSlotId }}
      className={className}
    >
      {content}
    </Link>
  )
}

export function TodaySchedule({
  sessions,
}: {
  sessions: DashboardTodaySession[]
}) {
  return (
    <Card size="sm" className="gap-0 overflow-hidden py-0">
      <div className="bg-muted px-4 py-3">
        <h2 className="font-heading text-sm font-medium">Jadwal Hari Ini</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Sesi les yang dijadwalkan hari ini beserta status absensinya.
        </p>
      </div>
      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CalendarClockIcon className="size-5" />
          </div>
          <p className="text-sm text-muted-foreground">
            Tidak ada jadwal les hari ini.
          </p>
        </div>
      ) : (
        <div>
          {sessions.map((item) => (
            <SessionItem
              key={`${item.scheduleSlotId}:${item.sessionDate}`}
              item={item}
            />
          ))}
        </div>
      )}
    </Card>
  )
}
