import { InlineIdentity } from "@/components/identity-cell"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { cn } from "cn"
import {
  actorRoleLabels,
  formatRequestTermsSummary,
  type ActivityLog,
  type LessonRequestType,
  type RequestTerms,
} from "@/lib/lesson-requests"
import { formatDateTime } from "@/lib/utils"

function dotClass(action: string) {
  if (action === "REQUEST_REJECTED" || action === "REQUEST_ADMIN_REJECTED") {
    return "size-2.5 rounded-full bg-destructive ring-4 ring-background"
  }
  if (action === "REQUEST_COUNTER_OFFERED") {
    return "size-3 rounded-full border-2 border-dashed border-amber-500 bg-background ring-4 ring-background"
  }
  if (
    action === "REQUEST_CANCELLED" ||
    action === "REQUEST_EXPIRED" ||
    action === "REQUEST_REVOKED" ||
    action === "ADJUSTMENT_CANCELLED" ||
    action === "TUTOR_OFFER_CANCELLED"
  ) {
    return "size-2.5 rounded-full bg-muted-foreground ring-4 ring-background"
  }
  if (
    action === "REQUEST_ACCEPTED" ||
    action === "REQUEST_ADMIN_APPROVED" ||
    action === "ADJUSTMENT_CREATED" ||
    action === "ADJUSTMENT_UPDATED" ||
    action === "TUTOR_OFFER_SUPERSEDED" ||
    action === "STUDENT_CREATED" ||
    action === "STUDENT_UPDATED" ||
    action === "STUDENT_LEVEL_CHANGED"
  ) {
    return "size-2.5 rounded-full bg-emerald-500 ring-4 ring-background"
  }
  return "size-2.5 rounded-full bg-primary ring-4 ring-background"
}

function asTerms(value: unknown): RequestTerms | null {
  if (!value || typeof value !== "object") {
    return null
  }
  const record = value as Record<string, unknown>
  const changeMode =
    record.changeMode === "TEMPORARY" || record.changeMode === "PERMANENT"
      ? record.changeMode
      : null
  const leaveChangeAction =
    record.leaveChangeAction === "SHORTEN" ||
    record.leaveChangeAction === "CANCEL"
      ? record.leaveChangeAction
      : null
  return {
    changeMode,
    newDayOfWeek:
      typeof record.newDayOfWeek === "number" ? record.newDayOfWeek : null,
    newStartTime:
      typeof record.newStartTime === "string" ? record.newStartTime : null,
    newEndTime:
      typeof record.newEndTime === "string" ? record.newEndTime : null,
    effectiveFrom:
      typeof record.effectiveFrom === "string" ? record.effectiveFrom : null,
    effectiveTo:
      typeof record.effectiveTo === "string" ? record.effectiveTo : null,
    leaveChangeAction,
    targetRequestId:
      typeof record.targetRequestId === "string"
        ? record.targetRequestId
        : null,
  }
}

function asWarnings(value: unknown): Array<{ message: string }> {
  if (!Array.isArray(value)) {
    return []
  }
  return value.flatMap((item) => {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as { message?: unknown }).message === "string"
    ) {
      return [{ message: (item as { message: string }).message }]
    }
    return []
  })
}

function ActivityDetails({
  log,
  requestType,
}: {
  log: ActivityLog
  requestType: LessonRequestType
}) {
  const previousTerms = asTerms(log.metadata.previousTerms)
  const newTerms = asTerms(log.metadata.newTerms)
  const warnings = asWarnings(log.metadata.warnings)

  if ((!previousTerms || !newTerms) && warnings.length === 0) {
    return null
  }

  return (
    <Collapsible className="mt-2">
      <CollapsibleTrigger className="text-xs font-medium text-primary underline-offset-4 hover:underline">
        Lihat detail
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 flex flex-col gap-2 rounded-md border border-border/80 bg-muted/30 px-3 py-2.5 text-xs">
        {previousTerms && newTerms ? (
          <>
            <div>
              <p className="font-medium text-muted-foreground">
                Ketentuan sebelumnya
              </p>
              <p className="mt-0.5">
                {formatRequestTermsSummary(requestType, previousTerms)}
              </p>
            </div>
            <div>
              <p className="font-medium text-muted-foreground">
                Ketentuan baru
              </p>
              <p className="mt-0.5">
                {formatRequestTermsSummary(requestType, newTerms)}
              </p>
            </div>
          </>
        ) : null}
        {warnings.length > 0 ? (
          <div>
            <p className="font-medium text-amber-700 dark:text-amber-400">
              Peringatan
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
              {warnings.map((warning, index) => (
                <li key={index}>{warning.message}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </CollapsibleContent>
    </Collapsible>
  )
}

export function ActivityTimeline({
  timeline,
  requestType,
}: {
  timeline: ActivityLog[]
  requestType: LessonRequestType
}) {
  if (timeline.length === 0) {
    return (
      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
        Belum ada aktivitas untuk permohonan ini.
      </p>
    )
  }

  return (
    <ol className="relative ml-2 space-y-6 border-l border-border">
      {timeline.map((log) => {
        const actorLabel = log.actor ? (
          <span className="inline-flex items-center gap-1.5">
            <InlineIdentity
              name={log.actor.name}
              avatarUrl={log.actor.avatarUrl}
            />
            <span>· {actorRoleLabels[log.actorRole]}</span>
          </span>
        ) : (
          actorRoleLabels[log.actorRole]
        )
        return (
          <li key={log.id} className="relative pl-5">
            <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
              <span className={cn(dotClass(log.action))} />
            </span>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-[13px] font-medium">{log.summary}</p>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {formatDateTime(log.createdAt)}
              </p>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{actorLabel}</p>
            {log.note ? (
              <p className="mt-1.5 text-[13px] whitespace-pre-wrap text-foreground">
                {log.note}
              </p>
            ) : null}
            <ActivityDetails log={log} requestType={requestType} />
          </li>
        )
      })}
    </ol>
  )
}
