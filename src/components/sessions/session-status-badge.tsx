import { Badge } from "@/components/ui/badge"
import {
  sessionStatusLabels,
  type LessonSessionStatus,
} from "@/lib/sessions"

const variantByStatus: Record<
  LessonSessionStatus,
  "secondary" | "default" | "destructive" | "outline"
> = {
  SCHEDULED: "secondary",
  PENDING_VERIFICATION: "secondary",
  COMPLETED: "default",
  ABSENT: "destructive",
  CANCELLED: "outline",
}

export function SessionStatusBadge({
  status,
}: {
  status: LessonSessionStatus
}) {
  return (
    <Badge variant={variantByStatus[status]}>
      {sessionStatusLabels[status]}
    </Badge>
  )
}
