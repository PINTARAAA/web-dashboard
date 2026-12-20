import { useEffect, useId, useRef, useState } from "react"
import { ChevronDownIcon, ClockIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const HOURS = Array.from({ length: 24 }, (_, index) => index)
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5)

function parseTime(value: string | undefined) {
  if (!value) {
    return null
  }
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (!match) {
    return null
  }
  return { hour: Number(match[1]), minute: Number(match[2]) }
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

function roundMinuteToStep(minute: number) {
  return Math.floor(minute / 5) * 5
}

function scrollToSelected(container: HTMLDivElement | null, selector: string) {
  if (!container) {
    return
  }
  const item = container.querySelector<HTMLElement>(selector)
  if (!item) {
    return
  }
  container.scrollTop = Math.max(
    0,
    item.offsetTop - container.clientHeight / 2 + item.offsetHeight / 2
  )
}

export function TimePicker({
  id,
  value,
  onChange,
  disabled = false,
  readOnly = false,
  invalid = false,
  placeholder,
  className,
  "aria-label": ariaLabel,
}: {
  id?: string
  value: string
  onChange?: (value: string) => void
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  placeholder?: string
  className?: string
  "aria-label"?: string
}) {
  const generatedId = useId()
  const resolvedId = id ?? generatedId
  const [open, setOpen] = useState(false)
  const hourColumnRef = useRef<HTMLDivElement>(null)
  const minuteColumnRef = useRef<HTMLDivElement>(null)

  const parsed = parseTime(value)
  const selectedHour = parsed?.hour ?? null
  const selectedMinute = parsed?.minute ?? null
  const resolvedPlaceholder = placeholder ?? (readOnly ? "—" : "Pilih jam")

  useEffect(() => {
    if (!open) {
      return
    }
    scrollToSelected(
      hourColumnRef.current,
      `[data-hour="${selectedHour ?? 0}"]`
    )
    scrollToSelected(
      minuteColumnRef.current,
      `[data-minute="${selectedMinute ?? 0}"]`
    )
  }, [open, selectedHour, selectedMinute])

  if (readOnly) {
    return (
      <output
        id={resolvedId}
        aria-label={ariaLabel}
        aria-invalid={invalid ? true : undefined}
        aria-readonly="true"
        tabIndex={-1}
        className={cn(
          "flex h-9 w-full min-w-0 items-center gap-1.5 rounded-md border border-input bg-muted/50 px-2.5 py-1 text-base text-muted-foreground shadow-xs md:text-sm",
          invalid &&
            "border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40",
          className
        )}
      >
        <ClockIcon className="size-4 shrink-0" />
        <span
          className={cn(
            "flex-1 truncate text-left tabular-nums",
            !value && "opacity-60"
          )}
        >
          {value || resolvedPlaceholder}
        </span>
      </output>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={resolvedId}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-invalid={invalid ? true : undefined}
            className={cn("w-full justify-start font-normal", className)}
          />
        }
      >
        <ClockIcon data-icon="inline-start" />
        <span
          className={cn(
            "flex-1 truncate text-left tabular-nums",
            !value && "text-muted-foreground"
          )}
        >
          {value || resolvedPlaceholder}
        </span>
        <ChevronDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent className="w-44 p-2" align="start">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1 text-center text-xs font-medium text-muted-foreground">
              Jam
            </p>
            <div
              ref={hourColumnRef}
              role="group"
              aria-label="Jam"
              className="relative h-60 overflow-y-auto pr-1"
            >
              {HOURS.map((hour) => (
                <Button
                  key={hour}
                  type="button"
                  variant={selectedHour === hour ? "default" : "ghost"}
                  size="sm"
                  data-hour={hour}
                  aria-pressed={selectedHour === hour}
                  className="mb-0.5 h-8 w-full justify-center font-normal tabular-nums"
                  onClick={() => {
                    onChange?.(
                      `${pad(hour)}:${pad(roundMinuteToStep(selectedMinute ?? 0))}`
                    )
                  }}
                >
                  {pad(hour)}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-center text-xs font-medium text-muted-foreground">
              Menit
            </p>
            <div
              ref={minuteColumnRef}
              role="group"
              aria-label="Menit"
              className="relative h-60 overflow-y-auto pr-1"
            >
              {MINUTES.map((minute) => (
                <Button
                  key={minute}
                  type="button"
                  variant={selectedMinute === minute ? "default" : "ghost"}
                  size="sm"
                  data-minute={minute}
                  aria-pressed={selectedMinute === minute}
                  className="mb-0.5 h-8 w-full justify-center font-normal tabular-nums"
                  onClick={() => {
                    onChange?.(`${pad(selectedHour ?? 0)}:${pad(minute)}`)
                    setOpen(false)
                  }}
                >
                  {pad(minute)}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
