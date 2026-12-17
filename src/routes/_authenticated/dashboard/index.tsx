import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import type { UserRole, UserStatus } from "@/lib/api"
import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: DashboardPage,
})

const roleLabels: Record<UserRole, string> = {
  ADMIN: "Admin",
  TUTOR: "Tutor",
  PARENT: "Wali Murid",
}

const statusLabels: Record<UserStatus, string> = {
  ACTIVE: "Aktif",
  SUSPENDED: "Ditangguhkan",
}

function DashboardPage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader items={[{ label: "Beranda" }]} />
      <PageContent>
        <Card>
          <CardHeader>
            <CardTitle>Dashboard</CardTitle>
            <CardDescription>Selamat datang, {user.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            <ItemGroup>
              <Item variant="outline">
                <ItemContent>
                  <ItemDescription>Nama</ItemDescription>
                  <ItemTitle>{user.name}</ItemTitle>
                </ItemContent>
              </Item>
              <Item variant="outline">
                <ItemContent>
                  <ItemDescription>Email</ItemDescription>
                  <ItemTitle>{user.email ?? "-"}</ItemTitle>
                </ItemContent>
              </Item>
              <Item variant="outline">
                <ItemContent>
                  <ItemDescription>Nomor telepon</ItemDescription>
                  <ItemTitle>{user.phone ?? "-"}</ItemTitle>
                </ItemContent>
              </Item>
              <Item variant="outline">
                <ItemContent>
                  <ItemDescription>Peran</ItemDescription>
                  <ItemTitle>{roleLabels[user.role]}</ItemTitle>
                </ItemContent>
              </Item>
              <Item variant="outline">
                <ItemContent>
                  <ItemDescription>Status</ItemDescription>
                  <ItemTitle>{statusLabels[user.status]}</ItemTitle>
                </ItemContent>
              </Item>
            </ItemGroup>
          </CardContent>
        </Card>
      </PageContent>
    </>
  )
}
