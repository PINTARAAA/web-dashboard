import { useMemo, useState } from "react"
import { CalendarIcon, ChevronDownIcon } from "lucide-react"
import { id as dayPickerLocale } from "react-day-picker/locale"
import type { Matcher } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn, formatDateOnly } from "@/lib/utils"

function parseDateOnly(value: string | undefined) {
  if (!value) {
    return undefined
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return undefined
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined
  }
  return date
}

function formatDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

function isEventFromSelect(event: Event) {
  const selector = '[data-slot="select-content"], [data-slot="select-trigger"]'
  if (event.target instanceof Element && event.target.closest(selector)) {
    return true
  }
  const relatedTarget =
    "relatedTarget" in event ? (event as FocusEvent).relatedTarget : null
  return (
    relatedTarget instanceof Element && Boolean(relatedTarget.closest(selector))
  )
}

export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  disabled = false,
  placeholder = "Pilih tanggal",
  clearable = false,
  invalid = false,
  className,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  disabled?: boolean
  placeholder?: string
  clearable?: boolean
  invalid?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)

  const selectedDate = parseDateOnly(value)
  const minDate = parseDateOnly(min)
  const maxDate = parseDateOnly(max)

  const disabledDays = useMemo(() => {
    const matchers: Matcher[] = []
    if (minDate) {
      matchers.push({ before: minDate })
    }
    if (maxDate) {
      matchers.push({ after: maxDate })
    }
    return matchers.length > 0 ? matchers : undefined
  }, [minDate, maxDate])

  const currentYear = new Date().getFullYear()
  const startMonth = minDate
    ? startOfMonth(minDate)
    : new Date(currentYear - 120, 0, 1)
  const endMonth = maxDate
    ? endOfMonth(maxDate)
    : new Date(currentYear + 20, 11, 31)
  const defaultMonth = selectedDate ?? minDate ?? maxDate ?? new Date()

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        const keepOpenForSelect =
          !nextOpen &&
          (eventDetails.reason === "outside-press" ||
            eventDetails.reason === "focus-out" ||
            eventDetails.reason === "escape-key") &&
          isEventFromSelect(eventDetails.event)
        if (keepOpenForSelect) {
          eventDetails.cancel()
          return
        }
        setOpen(nextOpen)
      }}
    >
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid ? true : undefined}
            className={cn("w-full justify-start font-normal", className)}
          />
        }
      >
        <CalendarIcon data-icon="inline-start" />
        <span
          className={
            value
              ? "flex-1 truncate text-left"
              : "flex-1 truncate text-left text-muted-foreground"
          }
        >
          {value ? formatDateOnly(value) : placeholder}
        </span>
        <ChevronDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          required={!clearable}
          selected={selectedDate}
          defaultMonth={defaultMonth}
          startMonth={startMonth}
          endMonth={endMonth}
          captionLayout="dropdown"
          locale={dayPickerLocale}
          disabled={disabledDays}
          onSelect={(date: Date | undefined) => {
            onChange(date ? formatDateValue(date) : "")
            setOpen(false)
          }}
        />
        {clearable && value ? (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
            >
              Hapus tanggal
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
