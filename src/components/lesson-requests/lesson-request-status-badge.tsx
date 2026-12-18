import { Badge } from "@/components/ui/badge"
import {
  lessonRequestStatusLabels,
  type LessonRequestStatus,
} from "@/lib/lesson-requests"

const variantByStatus: Record<
  LessonRequestStatus,
  "secondary" | "default" | "destructive" | "outline"
> = {
  PENDING_RESPONSE: "secondary",
  PENDING_ADMIN: "secondary",
  APPROVED: "default",
  REJECTED: "destructive",
  CANCELLED: "outline",
  EXPIRED: "outline",
}

export function LessonRequestStatusBadge({
  status,
}: {
  status: LessonRequestStatus
}) {
  return (
    <Badge variant={variantByStatus[status]}>
      {lessonRequestStatusLabels[status]}
    </Badge>
  )
}
