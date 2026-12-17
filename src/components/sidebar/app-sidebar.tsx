"use client"

import * as React from "react"
import { GalleryVerticalEndIcon, LayoutDashboardIcon } from "lucide-react"

import { NavMain } from "@/components/sidebar/nav-main"
import { NavProjects } from "@/components/sidebar/nav-projects"
import { NavUser } from "@/components/sidebar/nav-user"
import { TeamSwitcher } from "@/components/sidebar/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"
import type { PublicUser, UserRole } from "@/lib/api"

const roleLabels: Record<UserRole, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  PARENT: "Wali Murid",
}

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: PublicUser }) {
  const data = {
    user: {
      name: user.name,
      email: user.email ?? user.phone ?? "",
      avatar: undefined as string | undefined,
    },
    teams: [
      {
        name: "Pintara",
        logo: <GalleryVerticalEndIcon />,
        plan: roleLabels[user.role],
      },
    ],
    navMain: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: <LayoutDashboardIcon />,
        isActive: true,
        items: [
          {
            title: "Ikhtisar",
            url: "/dashboard",
          },
        ],
      },
    ],
    projects: [
      {
        name: "Dashboard",
        url: "/dashboard",
        icon: <LayoutDashboardIcon />,
      },
    ],
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
