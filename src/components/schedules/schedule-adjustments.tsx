import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  adjustmentKindLabels,
  adjustmentStatusLabels,
  type ScheduleSlotAdjustment,
} from "@/lib/lesson-requests"
import { dayOfWeekLabels } from "@/lib/registrations"
import { formatDateOnly } from "@/lib/utils"

function adjustmentPattern(adjustment: ScheduleSlotAdjustment) {
  if (
    adjustment.kind === "LEAVE" ||
    adjustment.kind === "TERMINATION"
  ) {
    return adjustment.kind === "LEAVE"
      ? "Sesi diblokir selama cuti"
      : "Slot dihentikan permanen"
  }
  const day =
    adjustment.newDayOfWeek !== null
      ? (dayOfWeekLabels[adjustment.newDayOfWeek] ?? "-")
      : "-"
  return `${day} · ${adjustment.newStartTime ?? "-"}–${adjustment.newEndTime ?? "-"}`
}

export function ScheduleAdjustmentsTable({
  adjustments,
  emptyMessage = "Belum ada penyesuaian jadwal yang diterapkan.",
  onRequestLeaveChange,
  canRequestLeaveChange,
}: {
  adjustments: ScheduleSlotAdjustment[]
  emptyMessage?: string
  onRequestLeaveChange?: (adjustment: ScheduleSlotAdjustment) => void
  canRequestLeaveChange?: (adjustment: ScheduleSlotAdjustment) => boolean
}) {
  if (adjustments.length === 0) {
    return (
      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    )
  }

  return (
    <div className="overflow-hidden rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Jenis</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Berlaku</TableHead>
            <TableHead>Pola baru / efek</TableHead>
            <TableHead className="pr-4 text-right">Keterangan</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {adjustments.map((adjustment) => {
            const showLeaveChangeAction =
              adjustment.kind === "LEAVE" &&
              adjustment.status === "ACTIVE" &&
              adjustment.effectiveTo !== null &&
              onRequestLeaveChange !== undefined &&
              (canRequestLeaveChange?.(adjustment) ?? true)
            return (
              <TableRow key={adjustment.id} className="align-top">
                <TableCell className="py-3 pl-4 font-medium">
                  {adjustmentKindLabels[adjustment.kind]}
                </TableCell>
                <TableCell className="py-3">
                  <Badge
                    variant={
                      adjustment.status === "ACTIVE" ? "default" : "outline"
                    }
                  >
                    {adjustmentStatusLabels[adjustment.status]}
                  </Badge>
                </TableCell>
                <TableCell className="py-3 text-sm text-muted-foreground">
                  {formatDateOnly(adjustment.effectiveFrom)}
                  {adjustment.effectiveTo
                    ? ` – ${formatDateOnly(adjustment.effectiveTo)}`
                    : " – seterusnya"}
                </TableCell>
                <TableCell className="py-3 text-sm">
                  {adjustmentPattern(adjustment)}
                </TableCell>
                <TableCell className="py-3 pr-4 text-right">
                  {showLeaveChangeAction ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRequestLeaveChange?.(adjustment)}
                    >
                      Perubahan Cuti
                    </Button>
                  ) : adjustment.status === "CANCELLED" ? (
                    <span className="text-xs text-muted-foreground">
                      {adjustment.cancelReason ?? "Dibatalkan"}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
