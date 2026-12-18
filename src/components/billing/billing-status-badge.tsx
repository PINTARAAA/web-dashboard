import { Badge } from "@/components/ui/badge"
import {
  invoiceStatusLabels,
  tutorPayoutStatusLabels,
  type InvoiceStatus,
  type TutorPayoutStatus,
} from "@/lib/billing"

const invoiceVariant: Record<InvoiceStatus, "secondary" | "default"> = {
  ISSUED: "secondary",
  PAID: "default",
}

const payoutVariant: Record<TutorPayoutStatus, "secondary" | "default"> = {
  ISSUED: "secondary",
  PAID: "default",
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge variant={invoiceVariant[status]}>
      {invoiceStatusLabels[status]}
    </Badge>
  )
}

export function TutorPayoutStatusBadge({
  status,
}: {
  status: TutorPayoutStatus
}) {
  return (
    <Badge variant={payoutVariant[status]}>
      {tutorPayoutStatusLabels[status]}
    </Badge>
  )
}
