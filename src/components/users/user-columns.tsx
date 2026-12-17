import {
  GraduationCapIcon,
  KeyRoundIcon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  UsersRoundIcon,
  UserXIcon,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ColumnDef } from "@tanstack/react-table"
import type { PublicUser, UserRole, UserStatus } from "@/lib/api"

export const userRoleLabels: Record<UserRole, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  PARENT: "Wali Murid",
}

export const userStatusLabels: Record<UserStatus, string> = {
  ACTIVE: "Aktif",
  SUSPENDED: "Ditangguhkan",
}

const roleIcons: Record<UserRole, React.ReactNode> = {
  ADMIN: <ShieldCheckIcon data-icon="inline-start" />,
  TUTOR: <GraduationCapIcon data-icon="inline-start" />,
  PARENT: <UsersRoundIcon data-icon="inline-start" />,
}

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  )
}

type UserColumnActions = {
  currentUserId: string
  onResetPassword: (user: PublicUser) => void
  onToggleStatus: (user: PublicUser) => void
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

export function createUserColumns({
  currentUserId,
  onResetPassword,
  onToggleStatus,
}: UserColumnActions): ColumnDef<PublicUser>[] {
  return [
    {
      accessorKey: "name",
      header: "Nama",
      meta: { title: "Nama", sortable: true },
      cell: ({ row }) => {
        const user = row.original

        return (
          <div className="flex items-center gap-2.5">
            <Avatar>
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <span className="font-medium">{user.name}</span>
          </div>
        )
      },
    },
    {
      accessorKey: "email",
      header: "Email",
      meta: { title: "Email", sortable: true },
      cell: ({ row }) => {
        const email = row.original.email

        return email ? (
          <span>{email}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      },
    },
    {
      accessorKey: "phone",
      header: "Nomor telepon",
      meta: { title: "Nomor telepon", sortable: true },
      cell: ({ row }) => {
        const phone = row.original.phone

        return phone ? (
          <span>{phone}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      },
    },
    {
      accessorKey: "role",
      header: "Peran",
      meta: { title: "Peran", sortable: true },
      cell: ({ row }) => (
        <Badge variant="outline">
          {roleIcons[row.original.role]}
          {userRoleLabels[row.original.role]}
        </Badge>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      meta: { title: "Status", sortable: true },
      cell: ({ row }) => {
        const status = row.original.status
        return (
          <Badge variant={status === "ACTIVE" ? "secondary" : "destructive"}>
            {userStatusLabels[status]}
          </Badge>
        )
      },
    },
    {
      accessorKey: "createdAt",
      header: "Dibuat",
      meta: { title: "Dibuat", sortable: true },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {dateFormatter.format(new Date(row.original.createdAt))}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const user = row.original

        if (user.id === currentUserId) {
          return (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="icon-sm"
                disabled
                aria-label={`Aksi untuk ${user.name}`}
              >
                <MoreHorizontalIcon />
              </Button>
            </div>
          )
        }

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk ${user.name}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onResetPassword(user)}>
                  <KeyRoundIcon />
                  Reset password
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant={user.status === "ACTIVE" ? "destructive" : "default"}
                  onClick={() => onToggleStatus(user)}
                >
                  {user.status === "ACTIVE" ? <UserXIcon /> : <UserCheckIcon />}
                  {user.status === "ACTIVE" ? "Tangguhkan" : "Aktifkan"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]
}
