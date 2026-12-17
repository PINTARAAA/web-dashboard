import { Badge } from "@/components/ui/badge"
import { offerStatusLabels, type OfferStatus } from "@/lib/offers"

const variantByStatus: Record<
  OfferStatus,
  "secondary" | "default" | "destructive"
> = {
  PENDING: "secondary",
  ACCEPTED: "default",
  REJECTED: "destructive",
}

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  return (
    <Badge variant={variantByStatus[status]}>
      {offerStatusLabels[status]}
    </Badge>
  )
}
