import { Badge } from "@/components/ui/badge"
import { cn } from "cn"
import {
  effectiveScheduleStateLabels,
  type EffectiveScheduleState,
} from "@/lib/lesson-requests"

const classNameByState: Record<EffectiveScheduleState, string | undefined> = {
  ACTIVE: undefined,
  CHANGED: undefined,
  ON_LEAVE:
    "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400",
  STOPPED:
    "border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/20",
  UPCOMING_CHANGE: undefined,
  UPCOMING_LEAVE: undefined,
  UPCOMING_TERMINATION: undefined,
}

const variantByState: Record<
  EffectiveScheduleState,
  "default" | "secondary" | "destructive" | "outline"
> = {
  ACTIVE: "default",
  CHANGED: "default",
  ON_LEAVE: "secondary",
  STOPPED: "destructive",
  UPCOMING_CHANGE: "outline",
  UPCOMING_LEAVE: "outline",
  UPCOMING_TERMINATION: "outline",
}

export function ScheduleEffectiveStateBadge({
  state,
}: {
  state: EffectiveScheduleState
}) {
  return (
    <Badge
      variant={variantByState[state]}
      className={cn(classNameByState[state])}
    >
      {effectiveScheduleStateLabels[state]}
    </Badge>
  )
}
