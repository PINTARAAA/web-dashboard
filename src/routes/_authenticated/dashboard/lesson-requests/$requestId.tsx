import { IdentityCell, InlineIdentity } from "@/components/identity-cell"
import { useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  TriangleAlertIcon,
} from "lucide-react"

import {
  CopyableId,
  DetailField,
  DetailSection,
  TimelineItem,
} from "@/components/billing/detail-section"
import { ActivityTimeline } from "@/components/lesson-requests/activity-timeline"
import {
  CounterOfferDialog,
  LessonRequestNoteDialog,
  type LessonRequestNoteAction,
} from "@/components/lesson-requests/lesson-request-action-dialogs"
import { LeaveChangeDialog } from "@/components/lesson-requests/create-lesson-request-dialog"
import { LessonRequestStatusBadge } from "@/components/lesson-requests/lesson-request-status-badge"
import { LessonRequestTerms } from "@/components/lesson-requests/lesson-request-terms"
import { LessonRequestTypeBadge } from "@/components/lesson-requests/lesson-request-type-badge"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { ScheduleAdjustmentsTable } from "@/components/schedules/schedule-adjustments"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import {
  getLeaveChangeBounds,
  getUserRoleLabel,
  lessonRequestQuery,
  lessonRequestStatusLabels,
  type LessonRequestAvailableAction,
} from "@/lib/lesson-requests"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels } from "@/lib/registrations"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/lesson-requests/$requestId"
)({
  component: LessonRequestDetailPage,
})

type DetailDialog =
  | { kind: "note"; action: LessonRequestNoteAction }
  | { kind: "counter" }
  | { kind: "leave-change" }
  | null

const actionOrder: LessonRequestAvailableAction[] = [
  "ACCEPT",
  "APPROVE",
  "COUNTER_OFFER",
  "REJECT",
  "CANCEL",
  "REVOKE",
]

const actionConfig: Record<
  LessonRequestAvailableAction,
  { label: string; variant: "default" | "outline" | "destructive" }
> = {
  ACCEPT: { label: "Setujui", variant: "default" },
  APPROVE: { label: "Setujui", variant: "default" },
  COUNTER_OFFER: { label: "Counter-offer", variant: "outline" },
  REJECT: { label: "Tolak", variant: "outline" },
  CANCEL: { label: "Batalkan", variant: "outline" },
  REVOKE: { label: "Cabut", variant: "destructive" },
}

function LessonRequestDetailPage() {
  const { requestId } = Route.useParams()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [dialog, setDialog] = useState<DetailDialog>(null)
  const query = useQuery(lessonRequestQuery(requestId))
  const item = query.data

  if (!user) {
    return null
  }

  const leaveAdjustment = item?.adjustments.find(
    (adjustment) =>
      adjustment.kind === "LEAVE" &&
      adjustment.status === "ACTIVE" &&
      adjustment.requestId === item.id
  )
  const leaveChangeTarget =
    item &&
    item.type === "LEAVE" &&
    item.status === "APPROVED" &&
    leaveAdjustment?.effectiveTo
      ? {
          id: item.id,
          effectiveFrom: leaveAdjustment.effectiveFrom,
          effectiveTo: leaveAdjustment.effectiveTo,
        }
      : null
  const leaveChangeBounds = leaveChangeTarget
    ? getLeaveChangeBounds(leaveChangeTarget)
    : null
  const canRequestLeaveChange =
    user.role !== "ADMIN" &&
    leaveChangeTarget !== null &&
    leaveChangeBounds?.canChange === true

  return (
    <>
      <PageHeader
        items={[
          { label: "Permohonan", to: "/dashboard/lesson-requests" },
          { label: item ? item.student.name : "Detail Permohonan" },
        ]}
      />
      <PageContent>
        <div className="mx-auto w-full max-w-6xl">
          {query.isLoading ? (
            <div className="flex flex-col gap-6">
              <div className="border-b border-border/80 pb-7">
                <Skeleton className="mb-3 h-4 w-28" />
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                  <Skeleton className="h-9 w-28" />
                </div>
              </div>
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="flex flex-col gap-6 lg:col-span-8">
                  <Skeleton className="h-40 w-full" />
                  <Skeleton className="h-28 w-full" />
                  <Skeleton className="h-56 w-full" />
                </div>
                <div className="flex flex-col gap-6 lg:col-span-4">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </div>
            </div>
          ) : query.isError || !item ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>
                  {query.isError
                    ? getErrorMessage(query.error)
                    : "Permohonan tidak ditemukan."}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void query.refetch()}
                >
                  Coba lagi
                </Button>
              </div>
              <div>
                <Button
                  variant="outline"
                  render={<Link to="/dashboard/lesson-requests" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-border/80 pb-7">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2.5 mb-3 w-fit text-muted-foreground"
                  render={<Link to="/dashboard/lesson-requests" />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Kembali ke daftar
                </Button>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
                        <span>Permohonan</span>
                        <InlineIdentity
                          name={item.student.name}
                          avatarUrl={item.student.avatarUrl}
                        />
                      </h1>
                      <LessonRequestStatusBadge status={item.status} />
                      <LessonRequestTypeBadge
                        type={item.type}
                        role={user.role}
                      />
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {dayOfWeekLabels[item.scheduleSlot.dayOfWeek] ?? "-"}
                      <span className="mx-1.5 text-border">·</span>
                      {item.scheduleSlot.startTime} –{" "}
                      {item.scheduleSlot.endTime}
                      <span className="mx-1.5 text-border">·</span>
                      {item.tutor.name}
                    </p>
                  </div>

                  {item.availableActions.length > 0 || canRequestLeaveChange ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canRequestLeaveChange ? (
                        <Button
                          variant="outline"
                          onClick={() =>
                            setDialog({ kind: "leave-change" })
                          }
                        >
                          <CalendarClockIcon data-icon="inline-start" />
                          Perubahan Cuti
                        </Button>
                      ) : null}
                      {actionOrder
                        .filter((action) =>
                          item.availableActions.includes(action)
                        )
                        .map((action) => {
                          const config = actionConfig[action]
                          return (
                            <Button
                              key={action}
                              variant={config.variant}
                              onClick={() =>
                                setDialog(
                                  action === "COUNTER_OFFER"
                                    ? { kind: "counter" }
                                    : {
                                        kind: "note",
                                        action: action.toLowerCase() as LessonRequestNoteAction,
                                      }
                                )
                              }
                            >
                              {config.label}
                            </Button>
                          )
                        })}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
                <main className="min-w-0 lg:col-span-8">
                  {item.warnings.length > 0 ? (
                    <div className="mb-8 rounded-md border border-amber-200/70 bg-amber-50 px-3 py-2.5 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                      <p className="flex items-center gap-1.5 font-medium">
                        <TriangleAlertIcon className="size-4" />
                        Peringatan jadwal
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-5">
                        {item.warnings.map((warning, index) => (
                          <li key={`${warning.code}-${index}`}>
                            {warning.message}
                            {warning.relatedScheduleSlotId ? (
                              <>
                                {" "}
                                <Link
                                  to="/dashboard/schedule/$scheduleSlotId"
                                  params={{
                                    scheduleSlotId:
                                      warning.relatedScheduleSlotId,
                                  }}
                                  className="font-medium underline underline-offset-4"
                                >
                                  Lihat jadwal
                                </Link>
                              </>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <DetailSection
                    title="Detail Permohonan"
                    description="Informasi siswa, pihak terkait, dan status permohonan."
                  >
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                      <DetailField label="Siswa">
                        <IdentityCell
                          name={item.student.name}
                          avatarUrl={item.student.avatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Tutor">
                        <IdentityCell
                          name={item.tutor.name}
                          avatarUrl={item.tutor.avatarUrl}
                          nameClassName="font-medium"
                        />
                      </DetailField>
                      <DetailField label="Diajukan oleh">
                        <IdentityCell
                          name={item.requester.name}
                          avatarUrl={item.requester.avatarUrl}
                          nameClassName="font-medium"
                          subtitle={getUserRoleLabel(item.requester.role)}
                        />
                      </DetailField>
                      <DetailField label="Terakhir diajukan oleh">
                        <IdentityCell
                          name={item.lastProposedBy.name}
                          avatarUrl={item.lastProposedBy.avatarUrl}
                          nameClassName="font-medium"
                          subtitle={getUserRoleLabel(item.lastProposedBy.role)}
                        />
                      </DetailField>
                      <DetailField label="Pihak lawan">
                        {item.counterparty ? (
                          <IdentityCell
                            name={item.counterparty.name}
                            avatarUrl={item.counterparty.avatarUrl}
                            nameClassName="font-medium"
                            subtitle={getUserRoleLabel(item.counterparty.role)}
                          />
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        )}
                      </DetailField>
                      <DetailField label="Status">
                        <LessonRequestStatusBadge status={item.status} />
                      </DetailField>
                      <DetailField
                        label="Mata pelajaran"
                        className="sm:col-span-2"
                      >
                        {item.scheduleSlot.subjects.length === 0 ? (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.scheduleSlot.subjects.map((subject) => (
                              <Badge
                                key={subject.id}
                                variant="secondary"
                                className="rounded-full border border-border/70 px-2.5 text-xs font-medium"
                              >
                                {subject.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </DetailField>
                      <DetailField label="Alasan" className="sm:col-span-2">
                        {item.reason ? (
                          <span className="font-normal whitespace-pre-wrap">
                            {item.reason}
                          </span>
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        )}
                      </DetailField>
                      {item.resolutionNote ? (
                        <DetailField
                          label="Catatan keputusan"
                          className="sm:col-span-2"
                        >
                          <span className="font-normal whitespace-pre-wrap">
                            {item.resolutionNote}
                          </span>
                        </DetailField>
                      ) : null}
                      {item.resolvedAt ? (
                        <DetailField label="Diselesaikan pada">
                          {formatDateTime(item.resolvedAt)}
                        </DetailField>
                      ) : null}
                    </dl>
                  </DetailSection>

                  <DetailSection
                    title="Ketentuan Permohonan"
                    description="Ketentuan terkini yang diajukan atau hasil negosiasi terakhir."
                  >
                    <LessonRequestTerms request={item} role={user.role} />
                  </DetailSection>

                  <DetailSection
                    title="Penyesuaian Jadwal"
                    description="Efek jadwal yang sudah disetujui atau sedang berlaku."
                  >
                    <ScheduleAdjustmentsTable adjustments={item.adjustments} />
                  </DetailSection>

                  <DetailSection
                    title="Riwayat Aktivitas"
                    description="Semua pengajuan, respons, dan perubahan yang tercatat."
                    withDivider={false}
                  >
                    <ActivityTimeline
                      timeline={item.timeline}
                      requestType={item.type}
                    />
                  </DetailSection>
                </main>

                <aside className="min-w-0 lg:col-span-4">
                  <div className="space-y-6 lg:sticky lg:top-20">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Informasi Permohonan
                      </h2>
                      <p className="mt-0.5 mb-6 text-[13px] text-muted-foreground">
                        Waktu pengajuan, pembaruan, dan keputusan.
                      </p>

                      <ol className="relative ml-2 space-y-6 border-l border-border">
                        <TimelineItem
                          active
                          title="Dibuat"
                          detail={formatDateTime(item.createdAt)}
                        />
                        <TimelineItem
                          active
                          title="Terakhir diajukan"
                          detail={`${item.lastProposedBy.name} · ${formatDateTime(item.updatedAt)}`}
                        />
                        <TimelineItem
                          active={Boolean(item.resolvedAt)}
                          title="Keputusan"
                          detail={
                            item.resolvedAt
                              ? formatDateTime(item.resolvedAt)
                              : lessonRequestStatusLabels[item.status]
                          }
                        />
                      </ol>

                      <div className="mt-6 space-y-4 border-t border-border/80 pt-5">
                        <CopyableId
                          label="ID Permohonan"
                          value={item.id}
                        />
                        <CopyableId
                          label="ID Slot Jadwal"
                          value={item.scheduleSlot.id}
                        />
                        <CopyableId
                          label="ID Penugasan"
                          value={item.assignmentId}
                        />
                      </div>

                      <div className="mt-6 flex flex-col gap-2 border-t border-border/80 pt-5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          render={
                            <Link
                              to="/dashboard/schedule/$scheduleSlotId"
                              params={{
                                scheduleSlotId: item.scheduleSlot.id,
                              }}
                            />
                          }
                        >
                          <CalendarClockIcon data-icon="inline-start" />
                          Buka Jadwal Les
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start"
                          render={
                            <Link
                              to="/dashboard/activities"
                              search={{
                                scheduleSlotId: item.scheduleSlot.id,
                              }}
                            />
                          }
                        >
                          Lihat aktivitas slot
                        </Button>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {dialog?.kind === "note" ? (
                <LessonRequestNoteDialog
                  request={item}
                  action={dialog.action}
                  viewerRole={user.role}
                  onClose={() => setDialog(null)}
                />
              ) : null}

              {dialog?.kind === "counter" ? (
                <CounterOfferDialog
                  request={item}
                  viewerRole={user.role}
                  onClose={() => setDialog(null)}
                />
              ) : null}

              {dialog?.kind === "leave-change" && leaveChangeTarget ? (
                <LeaveChangeDialog
                  scheduleSlotId={item.scheduleSlot.id}
                  studentName={item.student.name}
                  targetRequest={leaveChangeTarget}
                  onClose={() => setDialog(null)}
                  onCreated={(detail) => {
                    setDialog(null)
                    void navigate({
                      to: "/dashboard/lesson-requests/$requestId",
                      params: { requestId: detail.id },
                    })
                  }}
                />
              ) : null}
            </>
          )}
        </div>
      </PageContent>
    </>
  )
}
