import { useQuery } from "@tanstack/react-query"
import { CalendarClockIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { AssignmentSummary } from "@/lib/assignments"
import { getErrorMessage } from "@/lib/http"
import { dayOfWeekLabels } from "@/lib/registrations"
import { lessonScheduleQuery } from "@/lib/sessions"

export function AssignmentSchedulePanel({
  assignment,
}: {
  assignment: AssignmentSummary
}) {
  const scheduleResult = useQuery(lessonScheduleQuery(assignment.id))
  const schedule = scheduleResult.data ?? null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClockIcon className="size-4" />
          {assignment.tutorName}
        </CardTitle>
        <CardDescription>
          {assignment.studentName} · {assignment.gradeName}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {scheduleResult.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : scheduleResult.isError ? (
          <p className="text-destructive">
            {getErrorMessage(scheduleResult.error)}
          </p>
        ) : !schedule || schedule.slots.length === 0 ? (
          <p className="text-muted-foreground">
            Belum ada jadwal rutin aktif.
          </p>
        ) : (
          schedule.slots.map((slot) => (
            <div key={slot.id} className="rounded-md border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                <span>{dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}</span>
                <span className="tabular-nums">
                  {slot.startTime} – {slot.endTime}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {slot.subjects.map((subject) => (
                  <span
                    key={subject.id}
                    className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                  >
                    {subject.name}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
