import { useQueries } from "@tanstack/react-query"

import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "cn"
import type { AssignmentSummary } from "@/lib/assignments"
import { getErrorMessage } from "@/lib/http"
import { dayOfWeekLabels } from "@/lib/registrations"
import { lessonScheduleQuery, type LessonScheduleSlot } from "@/lib/sessions"

type ScheduleRow = {
  key: string
  assignment: AssignmentSummary
  slot: LessonScheduleSlot
  isActive: boolean
}

export function AssignmentScheduleTable({
  assignments,
}: {
  assignments: AssignmentSummary[]
}) {
  const scheduleResults = useQueries({
    queries: assignments.map((assignment) =>
      lessonScheduleQuery(assignment.id)
    ),
  })

  const isLoading = scheduleResults.some((result) => result.isLoading)
  const errorResult = scheduleResults.find((result) => result.isError)

  const rows: ScheduleRow[] = scheduleResults.flatMap((result, index) => {
    const assignment = assignments[index]
    const schedule = result.data
    if (!assignment || !schedule) {
      return []
    }
    return schedule.slots.map((slot) => ({
      key: `${assignment.id}-${slot.id}`,
      assignment,
      slot,
      isActive: schedule.isActive,
    }))
  })

  if (errorResult) {
    return (
      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
        {getErrorMessage(errorResult.error)}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Hari</TableHead>
            <TableHead>Jam</TableHead>
            <TableHead>Mata Pelajaran</TableHead>
            <TableHead>Tutor</TableHead>
            <TableHead className="w-28 pr-4">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 2 }).map((_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                <TableCell className="py-3 pl-4">
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-5 w-32" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell className="py-3 pr-4">
                  <Skeleton className="h-5 w-16" />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={5}
                className="h-24 text-center text-muted-foreground"
              >
                Belum ada jadwal rutin aktif.
              </TableCell>
            </TableRow>
          ) : (
            rows.map(({ key, assignment, slot, isActive }) => (
              <TableRow key={key} className="hover:bg-transparent">
                <TableCell className="py-3 pl-4 font-semibold">
                  {dayOfWeekLabels[slot.dayOfWeek] ?? "Hari"}
                </TableCell>
                <TableCell className="py-3 font-mono text-[13px] text-muted-foreground tabular-nums">
                  {slot.startTime} – {slot.endTime}
                </TableCell>
                <TableCell className="min-w-40 py-3 whitespace-normal">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {slot.subjects.length === 0 ? (
                      <span className="text-sm text-muted-foreground">
                        Belum ada mapel
                      </span>
                    ) : (
                      slot.subjects.map((subject) => (
                        <Badge
                          key={subject.id}
                          variant="secondary"
                          className="rounded-full border border-border/70 px-2.5 text-xs font-medium"
                        >
                          {subject.name}
                        </Badge>
                      ))
                    )}
                  </div>
                </TableCell>
                <TableCell className="min-w-40 py-3 whitespace-normal">
                  <span className="text-sm font-medium">
                    {assignment.tutorName}
                  </span>
                </TableCell>
                <TableCell className="py-3 pr-4">
                  <Badge
                    variant="outline"
                    className={cn(
                      "gap-1.5 rounded-full px-2.5 py-0.5 font-medium",
                      isActive
                        ? "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                        : "border-border bg-muted text-muted-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        isActive ? "bg-emerald-500" : "bg-muted-foreground"
                      )}
                    />
                    {isActive ? "Aktif" : "Nonaktif"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
