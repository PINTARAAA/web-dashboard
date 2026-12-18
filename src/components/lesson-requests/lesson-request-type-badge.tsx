import { Badge } from "@/components/ui/badge"
import type { UserRole } from "@/lib/api"
import {
  getLessonRequestTypeLabel,
  type LessonRequestType,
} from "@/lib/lesson-requests"

export function LessonRequestTypeBadge({
  type,
  role,
}: {
  type: LessonRequestType
  role?: UserRole
}) {
  return (
    <Badge variant="outline">
      {getLessonRequestTypeLabel(type, role)}
    </Badge>
  )
}
