import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import {
  ChevronsUpDownIcon,
  DownloadIcon,
  LogOutIcon,
  UserRoundIcon,
} from "lucide-react"
import { toast } from "sonner"

import { UserAvatar } from "@/components/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { logout } from "@/lib/api"
import { clearClientSession } from "@/lib/offline/session"
import { usePwaInstall } from "@/lib/pwa-install"
import { sessionQuery } from "@/lib/queries"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar?: string | null
  }
}) {
  const { isMobile } = useSidebar()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { canInstall, isIos, isStandalone, promptInstall } = usePwaInstall()
  const showInstall = !isStandalone && (canInstall || isIos)

  async function handleInstall() {
    if (canInstall) {
      await promptInstall()
      return
    }
    toast("Pasang aplikasi", {
      description:
        "Di Safari, ketuk tombol Bagikan lalu pilih Tambah ke Layar Utama.",
    })
  }

  const mutation = useMutation({
    mutationFn: async () => {
      try {
        await logout()
      } catch {
        return null
      }
      return null
    },
    onSuccess: async () => {
      await clearClientSession(queryClient, sessionQuery.queryKey)
      void navigate({ href: "/auth/login", replace: true })
    },
  })

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />
            }
          >
            <UserAvatar name={user.name} avatarUrl={user.avatar} />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs">{user.email}</span>
            </div>
            <ChevronsUpDownIcon className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-fit"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <UserAvatar name={user.name} avatarUrl={user.avatar} />
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{user.name}</span>
                    <span className="truncate text-xs">{user.email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => void navigate({ to: "/dashboard/profile" })}
            >
              <UserRoundIcon />
              Profil Saya
            </DropdownMenuItem>
            {showInstall ? (
              <DropdownMenuItem onClick={() => void handleInstall()}>
                <DownloadIcon />
                Install Aplikasi
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              <LogOutIcon />
              {mutation.isPending ? "Keluar..." : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
