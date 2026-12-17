import { Badge } from "@/components/ui/badge"
import {
  registrationWorkflowStatusLabels,
  type RegistrationWorkflowStatus,
} from "@/lib/registrations"

const statusVariants: Record<
  RegistrationWorkflowStatus,
  "secondary" | "default" | "destructive" | "outline"
> = {
  PENDING_VERIFICATION: "secondary",
  TUTOR_OFFERING: "default",
  COMPLETED: "outline",
  REJECTED: "destructive",
}

export function RegistrationStatusBadge({
  status,
}: {
  status: RegistrationWorkflowStatus
}) {
  return (
    <Badge variant={statusVariants[status]}>
      {registrationWorkflowStatusLabels[status]}
    </Badge>
  )
}
