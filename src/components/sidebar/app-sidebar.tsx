"use client"

import * as React from "react"
import {
  BabyIcon,
  BookOpenIcon,
  CalendarClockIcon,
  CalendarIcon,
  ClipboardListIcon,
  ContactIcon,
  FileClockIcon,
  GraduationCapIcon,
  HandCoinsIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  ReceiptTextIcon,
  SchoolIcon,
  SendIcon,
  UsersIcon,
} from "lucide-react"

import { NotificationBell } from "@/components/notifications/notification-bell"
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

type NavItem = {
  title: string
  url: string
  icon: React.ReactNode
}

type NavSection = {
  label: string
  items: NavItem[]
}

const dashboardItem: NavItem = {
  title: "Dashboard",
  url: "/dashboard",
  icon: <LayoutDashboardIcon />,
}

const studentsItem: NavItem = {
  title: "Data Siswa",
  url: "/dashboard/students",
  icon: <ContactIcon />,
}

const myChildrenItem: NavItem = {
  title: "Anak Saya",
  url: "/dashboard/students",
  icon: <BabyIcon />,
}

const registrationsItem: NavItem = {
  title: "Pendaftaran Siswa",
  url: "/dashboard/registrations",
  icon: <ClipboardListIcon />,
}

const offersItem: NavItem = {
  title: "Tawaran Les",
  url: "/dashboard/offers",
  icon: <SendIcon />,
}

const scheduleItem: NavItem = {
  title: "Jadwal Les",
  url: "/dashboard/schedule",
  icon: <CalendarClockIcon />,
}

const sessionsItem: NavItem = {
  title: "Sesi Les",
  url: "/dashboard/sessions",
  icon: <CalendarIcon />,
}

const requestsItem: NavItem = {
  title: "Permohonan",
  url: "/dashboard/lesson-requests",
  icon: <FileClockIcon />,
}

const activitiesItem: NavItem = {
  title: "Aktivitas",
  url: "/dashboard/activities",
  icon: <HistoryIcon />,
}

const invoicesItem: NavItem = {
  title: "Tagihan Wali",
  url: "/dashboard/invoices",
  icon: <ReceiptTextIcon />,
}

const payoutsItem: NavItem = {
  title: "Honor Tutor",
  url: "/dashboard/payouts",
  icon: <HandCoinsIcon />,
}

const sidebarSections: Record<UserRole, NavSection[]> = {
  ADMIN: [
    {
      label: "Utama",
      items: [dashboardItem],
    },
    {
      label: "Operasional",
      items: [
        registrationsItem,
        offersItem,
        scheduleItem,
        sessionsItem,
        requestsItem,
        activitiesItem,
      ],
    },
    {
      label: "Keuangan",
      items: [invoicesItem, payoutsItem],
    },
    {
      label: "Data Master",
      items: [
        studentsItem,
        {
          title: "Tutor",
          url: "/dashboard/tutors",
          icon: <GraduationCapIcon />,
        },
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
    },
    {
      label: "Administrasi",
      items: [
        {
          title: "Akun & Akses",
          url: "/dashboard/users",
          icon: <UsersIcon />,
        },
      ],
    },
  ],
  TUTOR: [
    {
      label: "Utama",
      items: [dashboardItem],
    },
    {
      label: "Mengajar",
      items: [
        offersItem,
        scheduleItem,
        sessionsItem,
        requestsItem,
        activitiesItem,
      ],
    },
    {
      label: "Keuangan",
      items: [payoutsItem],
    },
  ],
  PARENT: [
    {
      label: "Utama",
      items: [dashboardItem],
    },
    {
      label: "Anak & Les",
      items: [
        myChildrenItem,
        registrationsItem,
        scheduleItem,
        sessionsItem,
        requestsItem,
        activitiesItem,
      ],
    },
    {
      label: "Keuangan",
      items: [
        {
          title: "Tagihan",
          url: "/dashboard/invoices",
          icon: <ReceiptTextIcon />,
        },
      ],
    },
  ],
}

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: PublicUser }) {
  const data = {
    user: {
      name: user.name,
      email: user.email ?? user.phone ?? "",
      avatar: user.avatarUrl,
    },
    teams: [
      {
        name: "Jelajah Ilmu",
        logo: (
          <img
            src="/assets/images/logo.png"
            alt=""
            className="size-full rounded-md bg-white object-contain p-0.5"
          />
        ),
        plan: roleLabels[user.role],
      },
    ],
    sections: sidebarSections[user.role],
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="p-3 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:w-full">
            <TeamSwitcher teams={data.teams} />
          </div>
          <NotificationBell />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {data.sections.map((section) => (
          <NavMain
            key={section.label}
            label={section.label}
            items={section.items}
          />
        ))}
      </SidebarContent>
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
