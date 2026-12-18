import type { ReactNode } from "react"
import { CopyIcon } from "lucide-react"
import { toast } from "sonner"

export function DetailSection({
  title,
  description,
  children,
  withDivider = true,
}: {
  title: string
  description: string
  children: ReactNode
  withDivider?: boolean
}) {
  return (
    <section
      className={
        withDivider ? "mb-8 border-b border-border/80 pb-8" : undefined
      }
    >
      <div className="mb-5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  )
}

export function DetailField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  )
}

async function copyToClipboard(value: string, message: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
    } else {
      const textarea = document.createElement("textarea")
      textarea.value = value
      textarea.setAttribute("readonly", "")
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand("copy")
      document.body.removeChild(textarea)
    }
    toast.success(message)
  } catch {
    toast.error("Gagal menyalin ke clipboard.")
  }
}

export function CopyableId({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <div className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/50 px-2.5 py-1.5">
        <code
          className="truncate font-mono text-[11px] text-muted-foreground"
          title={value}
        >
          {value}
        </code>
        <button
          type="button"
          title={`Salin ${label}`}
          aria-label={`Salin ${label}`}
          onClick={() =>
            void copyToClipboard(value, `${label} berhasil disalin.`)
          }
          className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <CopyIcon className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

export function TimelineItem({
  active,
  title,
  detail,
}: {
  active: boolean
  title: string
  detail: string
}) {
  return (
    <li className="relative pl-5">
      <span className="absolute top-1 left-0 flex size-3 -translate-x-1/2 items-center justify-center">
        <span
          className={
            active
              ? "size-2.5 rounded-full bg-emerald-500 ring-4 ring-background"
              : "size-3 rounded-full border-2 border-dashed border-amber-500 bg-background ring-4 ring-background"
          }
        />
      </span>
      <p className="text-[13px] font-medium">{title}</p>
      <p
        className={
          active
            ? "mt-0.5 font-mono text-xs text-muted-foreground tabular-nums"
            : "mt-0.5 text-xs font-medium text-amber-700 dark:text-amber-400"
        }
      >
        {detail}
      </p>
    </li>
  )
}
