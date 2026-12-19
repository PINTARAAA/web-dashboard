import { UserAvatar } from "@/components/user-avatar"

export function IdentityCell({
  name,
  avatarUrl,
  subtitle,
  size = "default",
  className = "",
  nameClassName = "",
}: {
  name: string
  avatarUrl?: string | null
  subtitle?: React.ReactNode
  size?: "default" | "sm" | "lg"
  className?: string
  nameClassName?: string
}) {
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
      <UserAvatar name={name} avatarUrl={avatarUrl} size={size} className="shrink-0" />
      <div className="min-w-0">
        <span className={`block truncate ${nameClassName}`}>{name}</span>
        {subtitle ? (
          <div className="truncate text-xs text-muted-foreground">
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function InlineIdentity({
  name,
  avatarUrl,
  className = "",
}: {
  name: string
  avatarUrl?: string | null
  className?: string
}) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className}`}>
      <UserAvatar
        name={name}
        avatarUrl={avatarUrl}
        size="sm"
        className="size-4"
      />
      <span className="truncate">{name}</span>
    </span>
  )
}
