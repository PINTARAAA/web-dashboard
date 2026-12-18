import { useState } from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { DashboardGreeting } from "@/components/dashboard/dashboard-greeting"
import { MetricLedger } from "@/components/dashboard/metric-ledger"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { TodaySchedule } from "@/components/dashboard/today-schedule"
import { UrgentActions } from "@/components/dashboard/urgent-actions"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import {
  dashboardSummaryQuery,
  type DashboardQueueCategory,
} from "@/lib/dashboard"
import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: DashboardPage,
})

function DashboardPage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const { data: summary } = useSuspenseQuery(dashboardSummaryQuery)
  const [queueCategory, setQueueCategory] =
    useState<DashboardQueueCategory>("all")
  const user = session.user

  if (!user) {
    return null
  }

  return (
    <>
      <PageHeader items={[{ label: "Beranda" }]} />
      <PageContent>
        <DashboardGreeting name={user.name} summary={summary} />
        <MetricLedger summary={summary} />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-4 lg:col-span-8 lg:gap-6">
            <UrgentActions
              summary={summary}
              category={queueCategory}
              onCategoryChange={setQueueCategory}
            />
            <TodaySchedule sessions={summary.todaySessions} />
          </div>
          <aside className="lg:col-span-4">
            <QuickActions role={summary.role} />
          </aside>
        </div>
      </PageContent>
    </>
  )
}
