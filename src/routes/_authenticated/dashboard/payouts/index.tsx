import { useCallback, useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import type { SortingState } from "@tanstack/react-table"
import { ArrowLeftIcon, HandCoinsIcon } from "lucide-react"

import {
  PayPayoutDialog,
  type PayPayoutTarget,
} from "@/components/billing/billing-dialogs"
import { createPayoutColumns } from "@/components/billing/payout-columns"
import {
  createPeriodColumns,
  type BillingPeriodSummaryRow,
} from "@/components/billing/period-columns"
import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  formatPeriodLabel,
  myTutorPayoutsQuery,
  tutorPayoutPeriodsQuery,
  tutorPayoutStatusLabels,
  tutorPayoutsQuery,
  type TutorPayoutSortKey,
  type TutorPayoutStatus,
} from "@/lib/billing"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { payoutsSearchSchema, type PayoutsSearch } from "@/lib/search"

export const Route = createFileRoute("/_authenticated/dashboard/payouts/")({
  validateSearch: payoutsSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "TUTOR")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: PayoutsPage,
})

const statusOptions = (
  Object.keys(tutorPayoutStatusLabels) as TutorPayoutStatus[]
).map((status) => ({
  label: tutorPayoutStatusLabels[status],
  value: status,
}))

function isPayoutStatus(value: string | undefined): value is TutorPayoutStatus {
  return value === "ISSUED" || value === "PAID"
}

function PayoutsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user
  const isAdmin = currentUser?.role === "ADMIN"
  const [payTarget, setPayTarget] = useState<PayPayoutTarget | null>(null)

  const period = isAdmin ? routeSearch.period : undefined
  const hasPeriod = isAdmin && Boolean(period)
  const showPeriodList = isAdmin && !hasPeriod
  const showPayoutList = !isAdmin || hasPeriod
  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: TutorPayoutSortKey = routeSearch.sortBy ?? "issuedAt"
  const sortOrder = routeSearch.sortOrder ?? "desc"

  const params = useMemo(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      period,
      status: routeSearch.status,
    }),
    [page, limit, search, sortBy, sortOrder, period, routeSearch.status]
  )

  const periodParams = useMemo(() => ({ page, limit }), [page, limit])

  const query = useQuery({
    ...(isAdmin ? tutorPayoutsQuery(params) : myTutorPayoutsQuery(params)),
    enabled: showPayoutList,
    placeholderData: keepPreviousData,
  })

  const periodsQuery = useQuery({
    ...tutorPayoutPeriodsQuery(periodParams),
    enabled: showPeriodList,
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<PayoutsSearch>, resetPage = true) => {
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

  const openPeriod = useCallback(
    (nextPeriod: string) => {
      void navigate({
        search: (previous) => ({
          ...previous,
          period: nextPeriod,
          page: undefined,
          search: undefined,
          status: undefined,
        }),
        replace: false,
      })
    },
    [navigate]
  )

  const handleSearchChange = useCallback(
    (value: string) => {
      const next = value.trim() || undefined
      if (
        next === routeSearch.search?.trim() ||
        (next === undefined && routeSearch.search === undefined)
      ) {
        return
      }
      updateSearch({ search: next })
    },
    [routeSearch.search, updateSearch]
  )

  const sorting = useMemo<SortingState>(
    () => [{ id: sortBy, desc: sortOrder === "desc" }],
    [sortBy, sortOrder]
  )

  const handleSortingChange = useCallback(
    (next: SortingState) => {
      const first = next[0]
      if (!first) {
        return
      }

      const isDefault = first.id === "issuedAt" && first.desc
      updateSearch({
        sortBy: isDefault ? undefined : (first.id as TutorPayoutSortKey),
        sortOrder: isDefault ? undefined : first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterConfigs = useMemo<DataTableFilterConfig[]>(
    () => [
      {
        id: "status",
        label: "Status",
        type: "select",
        options: statusOptions,
        allLabel: "Semua status",
      },
    ],
    []
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      status: routeSearch.status ?? "",
    }),
    [routeSearch.status]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        status: isPayoutStatus(values.status) ? values.status : undefined,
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

  const columns = useMemo(
    () =>
      createPayoutColumns({
        role: currentUser?.role ?? "TUTOR",
        onView: (payout) =>
          void navigate({
            to: "/dashboard/payouts/$payoutId",
            params: { payoutId: payout.id },
          }),
        onPay: (payout) =>
          setPayTarget({
            id: payout.id,
            tutorName: payout.tutorName,
            period: payout.period,
            total: payout.total,
          }),
      }),
    [currentUser?.role, navigate]
  )

  const periodColumns = useMemo(
    () =>
      createPeriodColumns({
        kind: "payout",
        onOpen: openPeriod,
      }),
    [openPeriod]
  )

  const periodRows = useMemo<BillingPeriodSummaryRow[]>(
    () =>
      (periodsQuery.data?.data ?? []).map((item) => ({
        period: item.period,
        periodStart: item.periodStart,
        periodEnd: item.periodEnd,
        count: item.payoutCount,
        paidCount: item.paidCount,
        unpaidCount: item.unpaidCount,
        totalAmount: item.totalAmount,
        paidAmount: item.paidAmount,
        unpaidAmount: item.unpaidAmount,
      })),
    [periodsQuery.data]
  )

  if (!currentUser) {
    return null
  }

  const hasActiveFilters = Boolean(search || routeSearch.status)
  const periodLabel = period ? formatPeriodLabel(period) : ""
  const issueButton = isAdmin ? (
    <Button
      size="icon"
      className="sm:w-auto sm:gap-1.5 sm:px-2.5"
      aria-label="Terbitkan honor"
      onClick={() => void navigate({ to: "/dashboard/payouts/issue" })}
    >
      <HandCoinsIcon data-icon="inline-start" />
      <span className="hidden sm:inline">Terbitkan Honor</span>
    </Button>
  ) : null

  const activeQuery = showPayoutList ? query : periodsQuery
  const retry = () => void activeQuery.refetch()

  return (
    <>
      <PageHeader
        items={
          hasPeriod
            ? [
                { label: "Honor Tutor", to: "/dashboard/payouts" },
                { label: periodLabel },
              ]
            : [{ label: "Honor Tutor" }]
        }
      />
      <PageContent>
        {hasPeriod ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2.5 w-fit text-muted-foreground"
              render={<Link to="/dashboard/payouts" />}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Kembali ke daftar periode
            </Button>
            {issueButton}
          </div>
        ) : null}

        {activeQuery.isError ? (
          <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <span>{getErrorMessage(activeQuery.error)}</span>
            <Button variant="outline" size="sm" onClick={retry}>
              Coba lagi
            </Button>
          </div>
        ) : null}

        {showPayoutList ? (
          <DataTable
            columns={columns}
            data={query.data?.data ?? []}
            manual
            loading={
              query.isLoading || (query.isFetching && query.isPlaceholderData)
            }
            features={{
              search: isAdmin,
              sort: true,
              filter: true,
              pagination: true,
            }}
            searchValue={routeSearch.search ?? ""}
            onSearchChange={handleSearchChange}
            searchPlaceholder="Cari nama tutor..."
            sorting={sorting}
            onSortingChange={handleSortingChange}
            filterConfigs={filterConfigs}
            filterValues={filterValues}
            onFilterValuesChange={handleFilterValuesChange}
            page={page}
            pageSize={limit}
            total={query.data?.total ?? 0}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            getRowId={(item) => item.id}
            emptyMessage={
              hasActiveFilters
                ? "Tidak ada rekap honor yang cocok dengan pencarian atau filter."
                : isAdmin
                  ? "Belum ada rekap honor tutor pada periode ini."
                  : "Belum ada rekap honor."
            }
          />
        ) : (
          <DataTable
            columns={periodColumns}
            data={periodRows}
            manual
            loading={
              periodsQuery.isLoading ||
              (periodsQuery.isFetching && periodsQuery.isPlaceholderData)
            }
            features={{
              search: false,
              sort: false,
              filter: false,
              pagination: true,
            }}
            page={page}
            pageSize={limit}
            total={periodsQuery.data?.total ?? 0}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            getRowId={(item) => item.period}
            onRowClick={(item) => openPeriod(item.period)}
            emptyMessage={
              isAdmin
                ? "Belum ada periode rekap honor."
                : "Belum ada periode rekap honor untuk Anda."
            }
            toolbarActions={issueButton}
          />
        )}

        {payTarget ? (
          <PayPayoutDialog
            payout={payTarget}
            onClose={() => setPayTarget(null)}
          />
        ) : null}
      </PageContent>
    </>
  )
}
