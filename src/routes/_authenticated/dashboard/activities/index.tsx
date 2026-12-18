import { useCallback, useMemo } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"

import { createActivityColumns } from "@/components/activities/activity-columns"
import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  activitiesQuery,
  activityActionLabels,
  type ActivityAction,
  type ActivityListParams,
} from "@/lib/lesson-requests"
import { sessionQuery } from "@/lib/queries"
import {
  activitiesSearchSchema,
  type ActivitiesSearch,
} from "@/lib/search"

export const Route = createFileRoute(
  "/_authenticated/dashboard/activities/"
)({
  validateSearch: activitiesSearchSchema,
  component: ActivitiesPage,
})

const actionOptions = (
  Object.keys(activityActionLabels) as ActivityAction[]
).map((action) => ({
  label: activityActionLabels[action],
  value: action,
}))

const filterConfigs: DataTableFilterConfig[] = [
  {
    id: "action",
    label: "Aksi",
    type: "select",
    options: actionOptions,
    allLabel: "Semua aksi",
  },
  {
    id: "dateRange",
    label: "Rentang tanggal",
    type: "date-range",
    fromId: "dateFrom",
    toId: "dateTo",
    fromLabel: "Dari tanggal",
    toLabel: "Sampai tanggal",
  },
]

function isActivityAction(value: string | undefined): value is ActivityAction {
  return value !== undefined && value in activityActionLabels
}

function ActivitiesPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20

  const params = useMemo<ActivityListParams>(
    () => ({
      page,
      limit,
      action: routeSearch.action,
      dateFrom: routeSearch.dateFrom,
      dateTo: routeSearch.dateTo,
      requestId: routeSearch.requestId,
      studentId: routeSearch.studentId,
      scheduleSlotId: routeSearch.scheduleSlotId,
    }),
    [
      page,
      limit,
      routeSearch.action,
      routeSearch.dateFrom,
      routeSearch.dateTo,
      routeSearch.requestId,
      routeSearch.studentId,
      routeSearch.scheduleSlotId,
    ]
  )

  const query = useQuery({
    ...activitiesQuery(params),
    placeholderData: keepPreviousData,
  })

  const columns = useMemo(() => createActivityColumns(), [])

  const updateSearch = useCallback(
    (updates: Partial<ActivitiesSearch>, resetPage = true) => {
      void navigate({
        search: (previous) => ({
          ...previous,
          ...updates,
          ...(resetPage ? { page: undefined } : {}),
        }),
        replace: true,
      })
    },
    [navigate]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      action: routeSearch.action ?? "",
      dateFrom: routeSearch.dateFrom ?? "",
      dateTo: routeSearch.dateTo ?? "",
    }),
    [routeSearch.action, routeSearch.dateFrom, routeSearch.dateTo]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        action: isActivityAction(values.action) ? values.action : undefined,
        dateFrom: values.dateFrom || undefined,
        dateTo: values.dateTo || undefined,
      })
    },
    [updateSearch]
  )

  const handlePageChange = useCallback(
    (nextPage: number) => {
      updateSearch({ page: nextPage <= 1 ? undefined : nextPage }, false)
    },
    [updateSearch]
  )

  const handlePageSizeChange = useCallback(
    (nextLimit: number) => {
      updateSearch({ limit: nextLimit === 20 ? undefined : nextLimit })
    },
    [updateSearch]
  )

  if (!currentUser) {
    return null
  }

  const hasHiddenScopeFilter = Boolean(
    routeSearch.requestId ||
      routeSearch.studentId ||
      routeSearch.scheduleSlotId
  )
  const hasActiveFilters = Boolean(
    routeSearch.action ||
      routeSearch.dateFrom ||
      routeSearch.dateTo ||
      hasHiddenScopeFilter
  )

  return (
    <>
      <PageHeader items={[{ label: "Aktivitas" }]} />
      <PageContent>
        {hasHiddenScopeFilter ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/30 px-3 py-2 text-sm">
            <span className="text-muted-foreground">
              Menampilkan aktivitas untuk data terpilih.
            </span>
            <Button
              variant="outline"
              size="sm"
              render={
                <Link
                  to="/dashboard/activities"
                  search={{
                    action: routeSearch.action,
                    dateFrom: routeSearch.dateFrom,
                    dateTo: routeSearch.dateTo,
                    page: routeSearch.page,
                    limit: routeSearch.limit,
                  }}
                />
              }
            >
              Hapus filter data
            </Button>
          </div>
        ) : null}
        {query.isError ? (
          <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <span>{getErrorMessage(query.error)}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
            >
              Coba lagi
            </Button>
          </div>
        ) : null}
        <DataTable
          columns={columns}
          data={query.data?.data ?? []}
          manual
          loading={
            query.isLoading || (query.isFetching && query.isPlaceholderData)
          }
          features={{ filter: true, pagination: true }}
          filterConfigs={filterConfigs}
          filterValues={filterValues}
          onFilterValuesChange={handleFilterValuesChange}
          page={page}
          pageSize={limit}
          total={query.data?.total ?? 0}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          getRowId={(item) => item.id}
          onRowClick={(item) => {
            if (item.requestId) {
              void navigate({
                to: "/dashboard/lesson-requests/$requestId",
                params: { requestId: item.requestId },
              })
            }
          }}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada aktivitas yang cocok dengan filter."
              : currentUser.role === "TUTOR"
                ? "Belum ada aktivitas untuk slot mengajar Anda."
                : currentUser.role === "PARENT"
                  ? "Belum ada aktivitas untuk anak Anda."
                  : "Belum ada aktivitas."
          }
        />
      </PageContent>
    </>
  )
}
