import { StarIcon } from "lucide-react"
import { cn } from "cn"

import { MAX_SESSION_RATING } from "@/lib/sessions"

export function StarRatingInput({
  value,
  onChange,
  disabled = false,
}: {
  value: number | null
  onChange: (value: number | null) => void
  disabled?: boolean
}) {
  const stars = Array.from({ length: MAX_SESSION_RATING }, (_, index) => index + 1)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Rating sesi"
        className="flex items-center gap-0.5"
      >
        {stars.map((star) => {
          const selected = value !== null && star <= value
          return (
            <button
              key={star}
              type="button"
              aria-label={`${star} bintang`}
              aria-pressed={value === star}
              disabled={disabled}
              onClick={() => onChange(value === star ? null : star)}
              className="rounded-md p-1 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            >
              <StarIcon
                className={cn(
                  "size-7",
                  selected
                    ? "fill-amber-400 text-amber-400"
                    : "text-muted-foreground/40"
                )}
              />
            </button>
          )
        })}
      </div>
      <span className="text-sm text-muted-foreground">
        {value ? `${value}/5` : "Belum dinilai"}
      </span>
    </div>
  )
}

export function SessionRatingStars({ value }: { value: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`Rating ${value} dari ${MAX_SESSION_RATING}`}
    >
      {Array.from({ length: MAX_SESSION_RATING }, (_, index) => (
        <StarIcon
          key={index}
          className={cn(
            "size-4",
            index < value
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30"
          )}
        />
      ))}
    </span>
  )
}
