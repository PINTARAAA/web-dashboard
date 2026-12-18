import { Link } from "@tanstack/react-router"

import { DetailField } from "@/components/billing/detail-section"
import { dayOfWeekLabels } from "@/lib/registrations"
import {
  getLessonRequestTypeLabel,
  leaveChangeActionLabels,
  scheduleChangeModeLabels,
  type LessonRequestSummary,
} from "@/lib/lesson-requests"
import type { UserRole } from "@/lib/api"
import { formatDateOnly } from "@/lib/utils"

export function LessonRequestTerms({
  request,
  role,
}: {
  request: LessonRequestSummary
  role?: UserRole
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
      <DetailField label="Jenis permohonan">
        {getLessonRequestTypeLabel(request.type, role)}
      </DetailField>

      <DetailField label="Jadwal asal">
        {dayOfWeekLabels[request.scheduleSlot.dayOfWeek] ?? "-"}
        <span className="mx-1.5 text-border">·</span>
        <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
          {request.scheduleSlot.startTime} – {request.scheduleSlot.endTime}
        </span>
      </DetailField>

      {request.type === "SCHEDULE_CHANGE" ? (
        <>
          <DetailField label="Mode perubahan">
            {request.changeMode
              ? scheduleChangeModeLabels[request.changeMode]
              : "-"}
          </DetailField>
          <DetailField label="Jadwal baru">
            {request.newDayOfWeek
              ? (dayOfWeekLabels[request.newDayOfWeek] ?? "-")
              : "-"}
            <span className="mx-1.5 text-border">·</span>
            <span className="font-mono text-[13px] text-muted-foreground tabular-nums">
              {request.newStartTime ?? "-"}
              {request.newEndTime ? ` – ${request.newEndTime}` : ""}
            </span>
          </DetailField>
          <DetailField label="Berlaku mulai">
            {request.effectiveFrom
              ? formatDateOnly(request.effectiveFrom)
              : "-"}
          </DetailField>
          <DetailField label="Berlaku sampai">
            {request.changeMode === "PERMANENT" ? (
              "Seterusnya"
            ) : request.effectiveTo ? (
              formatDateOnly(request.effectiveTo)
            ) : (
              "-"
            )}
          </DetailField>
        </>
      ) : null}

      {request.type === "LEAVE" ? (
        <>
          <DetailField label="Tanggal mulai">
            {request.effectiveFrom
              ? formatDateOnly(request.effectiveFrom)
              : "-"}
          </DetailField>
          <DetailField label="Tanggal akhir">
            {request.effectiveTo ? formatDateOnly(request.effectiveTo) : "-"}
          </DetailField>
        </>
      ) : null}

      {request.type === "LEAVE_CHANGE" ? (
        <>
          <DetailField label="Tindakan">
            {request.leaveChangeAction
              ? leaveChangeActionLabels[request.leaveChangeAction]
              : "-"}
          </DetailField>
          <DetailField label="Tanggal akhir baru">
            {request.leaveChangeAction === "SHORTEN"
              ? request.effectiveTo
                ? formatDateOnly(request.effectiveTo)
                : "-"
              : "Cuti dibatalkan"}
          </DetailField>
          {request.targetRequestId ? (
            <DetailField label="Permohonan cuti asal" className="sm:col-span-2">
              <Link
                to="/dashboard/lesson-requests/$requestId"
                params={{ requestId: request.targetRequestId }}
                className="text-primary underline-offset-4 hover:underline"
              >
                Lihat permohonan cuti
              </Link>
            </DetailField>
          ) : null}
        </>
      ) : null}

      {request.type === "TERMINATION" ? (
        <DetailField label="Tanggal efektif berhenti">
          {request.effectiveFrom
            ? formatDateOnly(request.effectiveFrom)
            : "-"}
        </DetailField>
      ) : null}
    </dl>
  )
}
