import { cn } from "cn"

import {
  registrationWorkflowStatusLabels,
  type RegistrationWorkflowStatus,
} from "@/lib/registrations"

const statusStyles: Record<
  RegistrationWorkflowStatus,
  { pill: string; dot: string; ping?: string }
> = {
  PENDING_VERIFICATION: {
    pill: "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400",
    dot: "bg-amber-500",
    ping: "bg-amber-400",
  },
  TUTOR_OFFERING: {
    pill: "border-blue-200/70 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  COMPLETED: {
    pill: "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  REJECTED: {
    pill: "border-red-200/70 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400",
    dot: "bg-red-500",
  },
}

export function RegistrationStatusBadge({
  status,
  className,
}: {
  status: RegistrationWorkflowStatus
  className?: string
}) {
  const style = statusStyles[status]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style.pill,
        className
      )}
    >
      <span className="relative flex size-2">
        {style.ping ? (
          <span
            className={cn(
              "absolute inline-flex size-full animate-ping rounded-full opacity-75",
              style.ping
            )}
          />
        ) : null}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            style.dot
          )}
        />
      </span>
      {registrationWorkflowStatusLabels[status]}
    </span>
  )
}
