import { Badge } from "@/components/ui/badge"
import {
  registrationStatusLabels,
  type RegistrationStatus,
} from "@/lib/registrations"

const statusVariants: Record<
  RegistrationStatus,
  "secondary" | "default" | "destructive"
> = {
  PENDING: "secondary",
  VERIFIED: "default",
  REJECTED: "destructive",
}

export function RegistrationStatusBadge({
  status,
}: {
  status: RegistrationStatus
}) {
  return (
    <Badge variant={statusVariants[status]}>
      {registrationStatusLabels[status]}
    </Badge>
  )
}
