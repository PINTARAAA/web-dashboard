import { Skeleton } from "@/components/ui/skeleton"
import type { PublicLandingStats } from "@/lib/public-landing"

const numberFormatter = new Intl.NumberFormat("id-ID")
const ratingFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
})

export function StatsSection({
  stats,
  isLoading,
}: {
  stats?: PublicLandingStats
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <section
        aria-label="Statistik Jelajah Ilmu"
        className="mx-auto w-full max-w-6xl px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8"
      >
        <div className="grid gap-6 rounded-2xl bg-card p-6 ring-1 ring-foreground/10 sm:grid-cols-3 sm:p-8">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex flex-col items-center gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (!stats) {
    return null
  }

  const items: Array<{ value: string; label: string; hint?: string }> = []
  if (stats.students > 0) {
    items.push({
      value: `${numberFormatter.format(stats.students)}+`,
      label: "Siswa Terdaftar",
    })
  }
  if (stats.tutors > 0) {
    items.push({
      value: `${numberFormatter.format(stats.tutors)}+`,
      label: "Tutor Berpengalaman",
    })
  }
  if (stats.rating !== null) {
    items.push({
      value: `${ratingFormatter.format(stats.rating)}/5`,
      label: "Rating Kepuasan Wali Murid",
      hint:
        stats.ratingCount > 0
          ? `Dari ${numberFormatter.format(stats.ratingCount)} penilaian`
          : undefined,
    })
  }

  if (items.length === 0) {
    return null
  }

  return (
    <section
      aria-label="Statistik Jelajah Ilmu"
      className="mx-auto w-full max-w-6xl px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8"
    >
      <div
        className={
          items.length === 3
            ? "grid divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            : items.length === 2
              ? "grid divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0"
              : "grid rounded-2xl bg-card ring-1 ring-foreground/10"
        }
      >
        {items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col items-center gap-1 px-5 py-6 text-center sm:px-6 sm:py-8"
          >
            <p className="font-heading text-3xl font-semibold tracking-tight text-foreground tabular-nums sm:text-4xl">
              {item.value}
            </p>
            <p className="text-sm font-medium text-foreground sm:text-base">
              {item.label}
            </p>
            {item.hint ? (
              <p className="text-xs text-muted-foreground">{item.hint}</p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
