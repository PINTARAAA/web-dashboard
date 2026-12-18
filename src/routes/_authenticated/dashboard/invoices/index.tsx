import { useCallback, useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import type { SortingState } from "@tanstack/react-table"
import { ArrowLeftIcon, ReceiptTextIcon } from "lucide-react"

import {
  PayInvoiceDialog,
  type PayInvoiceTarget,
} from "@/components/billing/billing-dialogs"
import { createInvoiceColumns } from "@/components/billing/invoice-columns"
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
  invoicePeriodsQuery,
  invoiceStatusLabels,
  invoicesQuery,
  myInvoicesQuery,
  type InvoiceSortKey,
  type InvoiceStatus,
} from "@/lib/billing"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { invoicesSearchSchema, type InvoicesSearch } from "@/lib/search"

export const Route = createFileRoute("/_authenticated/dashboard/invoices/")({
  validateSearch: invoicesSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: InvoicesPage,
})

const statusOptions = (Object.keys(invoiceStatusLabels) as InvoiceStatus[]).map(
  (status) => ({
    label: invoiceStatusLabels[status],
    value: status,
  })
)

function isInvoiceStatus(value: string | undefined): value is InvoiceStatus {
  return value === "ISSUED" || value === "PAID"
}

function InvoicesPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user
  const isAdmin = currentUser?.role === "ADMIN"
  const [payTarget, setPayTarget] = useState<PayInvoiceTarget | null>(null)

  const period = isAdmin ? routeSearch.period : undefined
  const hasPeriod = isAdmin && Boolean(period)
  const showPeriodList = isAdmin && !hasPeriod
  const showInvoiceList = !isAdmin || hasPeriod
  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: InvoiceSortKey = routeSearch.sortBy ?? "issuedAt"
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
    ...(isAdmin ? invoicesQuery(params) : myInvoicesQuery(params)),
    enabled: showInvoiceList,
    placeholderData: keepPreviousData,
  })

  const periodsQuery = useQuery({
    ...invoicePeriodsQuery(periodParams),
    enabled: showPeriodList,
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<InvoicesSearch>, resetPage = true) => {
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
        sortBy: isDefault ? undefined : (first.id as InvoiceSortKey),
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
        status: isInvoiceStatus(values.status) ? values.status : undefined,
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
      createInvoiceColumns({
        role: currentUser?.role ?? "PARENT",
        onView: (invoice) =>
          void navigate({
            to: "/dashboard/invoices/$invoiceId",
            params: { invoiceId: invoice.id },
          }),
        onPay: (invoice) =>
          setPayTarget({
            id: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            parentName: invoice.parentName,
            total: invoice.total,
          }),
      }),
    [currentUser?.role, navigate]
  )

  const periodColumns = useMemo(
    () =>
      createPeriodColumns({
        kind: "invoice",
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
        count: item.invoiceCount,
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
  const pageLabel = isAdmin ? "Tagihan Wali" : "Tagihan"
  const periodLabel = period ? formatPeriodLabel(period) : ""
  const issueButton = isAdmin ? (
    <Button
      size="icon"
      className="sm:w-auto sm:gap-1.5 sm:px-2.5"
      aria-label="Terbitkan invoice"
      onClick={() => void navigate({ to: "/dashboard/invoices/issue" })}
    >
      <ReceiptTextIcon data-icon="inline-start" />
      <span className="hidden sm:inline">Terbitkan Invoice</span>
    </Button>
  ) : null

  const activeQuery = showInvoiceList ? query : periodsQuery
  const retry = () => void activeQuery.refetch()

  return (
    <>
      <PageHeader
        items={
          hasPeriod
            ? [
                { label: pageLabel, to: "/dashboard/invoices" },
                { label: periodLabel },
              ]
            : [{ label: pageLabel }]
        }
      />
      <PageContent>
        {hasPeriod ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2.5 w-fit text-muted-foreground"
              render={<Link to="/dashboard/invoices" />}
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

        {showInvoiceList ? (
          <DataTable
            columns={columns}
            data={query.data?.data ?? []}
            manual
            loading={
              query.isLoading || (query.isFetching && query.isPlaceholderData)
            }
            features={{
              search: true,
              sort: true,
              filter: true,
              pagination: true,
            }}
            searchValue={routeSearch.search ?? ""}
            onSearchChange={handleSearchChange}
            searchPlaceholder={
              isAdmin
                ? "Cari nomor invoice atau nama wali murid..."
                : "Cari nomor invoice..."
            }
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
                ? "Tidak ada invoice yang cocok dengan pencarian atau filter."
                : isAdmin
                  ? "Belum ada invoice pada periode ini."
                  : "Belum ada tagihan."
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
                ? "Belum ada periode invoice."
                : "Belum ada periode tagihan untuk Anda."
            }
            toolbarActions={issueButton}
          />
        )}

        {payTarget ? (
          <PayInvoiceDialog
            invoice={payTarget}
            onClose={() => setPayTarget(null)}
          />
        ) : null}
      </PageContent>
    </>
  )
}
