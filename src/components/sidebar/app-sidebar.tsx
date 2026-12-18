"use client"

import * as React from "react"
import {
  BookOpenIcon,
  CalendarClockIcon,
  CalendarIcon,
  ClipboardListIcon,
  GalleryVerticalEndIcon,
  GraduationCapIcon,
  HandCoinsIcon,
  IdCardIcon,
  LayoutDashboardIcon,
  ReceiptTextIcon,
  SchoolIcon,
  SendIcon,
  UsersIcon,
} from "lucide-react"

import { NavMain } from "@/components/sidebar/nav-main"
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
      },
      ...(user.role === "ADMIN" || user.role === "PARENT"
        ? [
            {
              title: "Pendaftaran Siswa",
              url: "/dashboard/registrations",
              icon: <ClipboardListIcon />,
            },
          ]
        : []),
      ...(user.role === "ADMIN"
        ? [
            {
              title: "Tutor",
              url: "/dashboard/tutors",
              icon: <GraduationCapIcon />,
            },
          ]
        : []),
      ...(user.role === "TUTOR"
        ? [
            {
              title: "Profil Tutor",
              url: "/dashboard/tutor-profile",
              icon: <IdCardIcon />,
            },
          ]
        : []),
      ...(user.role === "ADMIN" || user.role === "TUTOR"
        ? [
            {
              title: "Tawaran Les",
              url: "/dashboard/offers",
              icon: <SendIcon />,
            },
          ]
        : []),
      {
        title: "Jadwal Les",
        url: "/dashboard/schedule",
        icon: <CalendarClockIcon />,
      },
      {
        title: "Sesi Les",
        url: "/dashboard/sessions",
        icon: <CalendarIcon />,
      },
      ...(user.role === "PARENT"
        ? [
            {
              title: "Tagihan",
              url: "/dashboard/invoices",
              icon: <ReceiptTextIcon />,
            },
          ]
        : []),
      ...(user.role === "TUTOR"
        ? [
            {
              title: "Honor Tutor",
              url: "/dashboard/payouts",
              icon: <HandCoinsIcon />,
            },
          ]
        : []),
    ],
    navKeuangan: [
      {
        title: "Tagihan Wali",
        url: "/dashboard/invoices",
        icon: <ReceiptTextIcon />,
      },
      {
        title: "Honor Tutor",
        url: "/dashboard/payouts",
        icon: <HandCoinsIcon />,
      },
    ],
    navAdministrasi: [
      {
        title: "Akun & Akses",
        url: "/dashboard/users",
        icon: <UsersIcon />,
      },
    ],
    navMasterData: [
      {
        title: "Jenjang Pendidikan",
        url: "/dashboard/master-data/education-levels",
        icon: <SchoolIcon />,
      },
      {
        title: "Mata Pelajaran",
        url: "/dashboard/master-data/subjects",
        icon: <BookOpenIcon />,
      },
    ],
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="p-3 group-data-[collapsible=icon]:p-2">
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        {user.role === "ADMIN" ? (
          <NavMain label="Keuangan" items={data.navKeuangan} />
        ) : null}
        {user.role === "ADMIN" ? (
          <NavMain label="Administrasi" items={data.navAdministrasi} />
        ) : null}
        {user.role === "ADMIN" ? (
          <NavMain label="Master Data" items={data.navMasterData} />
        ) : null}
      </SidebarContent>
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
