import { useState } from "react"
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]

function parseMonth(value: string | undefined) {
  if (!value) {
    return null
  }
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  if (month < 1 || month > 12) {
    return null
  }
  return { year, month }
}

function formatMonthValue(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`
}

function formatMonthLabel(value: string) {
  const parsed = parseMonth(value)
  if (!parsed) {
    return value
  }
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(parsed.year, parsed.month - 1, 1))
}

export function MonthPicker({
  id,
  value,
  onChange,
  minMonth,
  maxMonth,
  disabled = false,
  placeholder = "Pilih bulan",
  clearable = false,
  invalid = false,
  className,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  minMonth?: string
  maxMonth?: string
  disabled?: boolean
  placeholder?: string
  clearable?: boolean
  invalid?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = parseMonth(value)
  const min = parseMonth(minMonth)
  const max = parseMonth(maxMonth)
  const currentYear = new Date().getFullYear()
  const [viewYear, setViewYear] = useState(
    selected?.year ?? min?.year ?? currentYear
  )

  const minYear = min?.year
  const maxYear = max?.year
  const previousDisabled =
    disabled || (minYear !== undefined && viewYear <= minYear)
  const nextDisabled =
    disabled || (maxYear !== undefined && viewYear >= maxYear)

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) {
      setViewYear(selected?.year ?? min?.year ?? currentYear)
    }
  }

  const now = new Date()
  const currentMonthValue = formatMonthValue(
    now.getFullYear(),
    now.getMonth() + 1
  )

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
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
          {value ? formatMonthLabel(value) : placeholder}
        </span>
        <ChevronDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Tahun sebelumnya"
            disabled={previousDisabled}
            onClick={() => setViewYear((year) => year - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span className="text-sm font-medium">{viewYear}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Tahun berikutnya"
            disabled={nextDisabled}
            onClick={() => setViewYear((year) => year + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {MONTHS.map((label, index) => {
            const month = index + 1
            const monthValue = formatMonthValue(viewYear, month)
            const isSelected = value === monthValue
            const isCurrent = monthValue === currentMonthValue
            const isDisabled =
              disabled ||
              (minMonth !== undefined && monthValue < minMonth) ||
              (maxMonth !== undefined && monthValue > maxMonth)
            return (
              <Button
                key={label}
                type="button"
                variant={isSelected ? "default" : "ghost"}
                size="sm"
                disabled={isDisabled}
                aria-pressed={isSelected}
                className={cn(
                  "h-9 w-full font-normal",
                  isCurrent &&
                    !isSelected &&
                    "ring-1 ring-primary/40 ring-inset"
                )}
                onClick={() => {
                  onChange(monthValue)
                  setOpen(false)
                }}
              >
                {label}
              </Button>
            )
          })}
        </div>
        {clearable && value ? (
          <div className="mt-3 border-t pt-2">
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
              Hapus bulan
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
