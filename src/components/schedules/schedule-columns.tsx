import { IdentityCell } from "@/components/identity-cell"
import type { ColumnDef } from "@tanstack/react-table"
import { ClipboardCheckIcon } from "lucide-react"

import { ScheduleEffectiveStateBadge } from "@/components/schedules/schedule-effective-state-badge"
import { Button } from "@/components/ui/button"
import { dayOfWeekLabels } from "@/lib/registrations"
import {
  resolveSlotSchedule,
  type ScheduleSlotItem,
} from "@/lib/schedules"
import { todayUtcDateOnly } from "@/lib/utils"

export function createScheduleColumns({
  canRecordAttendance,
  onRecordAttendance,
}: {
  canRecordAttendance: (item: ScheduleSlotItem) => boolean
  onRecordAttendance: (item: ScheduleSlotItem) => void
}): ColumnDef<ScheduleSlotItem>[] {
  const columns: ColumnDef<ScheduleSlotItem>[] = [
    {
      accessorKey: "dayOfWeek",
      header: "Hari",
      meta: { title: "Hari", sortable: true },
      cell: ({ row }) => (
        <span className="font-medium">
          {dayOfWeekLabels[row.original.dayOfWeek] ?? "-"}
        </span>
      ),
    },
    {
      id: "time",
      accessorFn: (row) => `${row.startTime}-${row.endTime}`,
      header: "Jam",
      meta: { title: "Jam", sortable: true },
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.startTime} – {row.original.endTime}
        </span>
      ),
    },
    {
      id: "student",
      accessorFn: (row) => row.student.name,
      header: "Murid",
      meta: { title: "Murid", sortable: true },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.student.name}
          avatarUrl={row.original.student.avatarUrl}
          subtitle={row.original.student.gradeName}
          nameClassName="font-medium"
        />
      ),
    },
    {
      id: "tutor",
      accessorFn: (row) => row.tutor.name,
      header: "Tutor",
      meta: { title: "Tutor", sortable: true },
      cell: ({ row }) => (
        <IdentityCell
          name={row.original.tutor.name}
          avatarUrl={row.original.tutor.avatarUrl}
        />
      ),
    },
    {
      id: "subjects",
      accessorFn: (row) => row.subjects.map((subject) => subject.name).join(", "),
      header: "Mata Pelajaran",
      meta: { title: "Mata Pelajaran", sortable: true },
      cell: ({ row }) =>
        row.original.subjects.length === 0 ? (
          <span className="text-muted-foreground">-</span>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {row.original.subjects.map((subject) => (
              <span
                key={subject.id}
                className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
              >
                {subject.name}
              </span>
            ))}
          </div>
        ),
    },
    {
      id: "effectiveState",
      accessorFn: (row) => row.effectiveState,
      header: "Status",
      meta: { title: "Status" },
      cell: ({ row }) => {
        const slot = row.original
        const pattern = resolveSlotSchedule(slot, todayUtcDateOnly())
        return (
          <div className="flex flex-col items-start gap-1">
            <ScheduleEffectiveStateBadge state={slot.effectiveState} />
            {pattern.blocked ? (
              <span className="text-xs text-muted-foreground">
                Absensi diblokir
              </span>
            ) : pattern.adjustment ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                Efektif: {dayOfWeekLabels[pattern.dayOfWeek] ?? "-"}{" "}
                {pattern.startTime}–{pattern.endTime}
              </span>
            ) : null}
          </div>
        )
      },
    },
  ]

  columns.push({
    id: "actions",
    header: "Aksi",
    meta: { headerClassName: "text-right", className: "text-right" },
    cell: ({ row }) =>
      canRecordAttendance(row.original) ? (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => {
              event.stopPropagation()
              onRecordAttendance(row.original)
            }}
          >
            <ClipboardCheckIcon data-icon="inline-start" />
            Catat Absensi
          </Button>
        </div>
      ) : (
        <span className="block text-right text-muted-foreground">-</span>
      ),
  })

  return columns
}
