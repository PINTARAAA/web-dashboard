import { useCallback, useMemo } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { createOfferColumns } from "@/components/offers/offer-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  offerStatusLabels,
  offersQuery,
  type OfferListParams,
  type OfferStatus,
} from "@/lib/offers"
import { sessionQuery } from "@/lib/queries"
import { offersSearchSchema, type OffersSearch } from "@/lib/search"

export const Route = createFileRoute("/_authenticated/dashboard/offers/")({
  validateSearch: offersSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "TUTOR")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: OffersPage,
})

const statusOptions = (
  Object.keys(offerStatusLabels) as OfferStatus[]
).map((status) => ({
  label: offerStatusLabels[status],
  value: status,
}))

const filterConfigs: DataTableFilterConfig[] = [
  {
    id: "status",
    label: "Status",
    type: "select",
    options: statusOptions,
    allLabel: "Semua status",
  },
]

function isOfferStatus(value: string | undefined): value is OfferStatus {
  return value === "PENDING" || value === "ACCEPTED" || value === "REJECTED"
}

function OffersPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20

  const params = useMemo<OfferListParams>(
    () => ({
      page,
      limit,
      status: routeSearch.status,
      registrationId: routeSearch.registrationId,
    }),
    [page, limit, routeSearch.status, routeSearch.registrationId]
  )

  const query = useQuery({
    ...offersQuery(params),
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<OffersSearch>, resetPage = true) => {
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
      status: routeSearch.status ?? "",
    }),
    [routeSearch.status]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        status: isOfferStatus(values.status) ? values.status : undefined,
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
      createOfferColumns({
        role: currentUser?.role ?? "TUTOR",
        onView: (offer) =>
          void navigate({
            to: "/dashboard/offers/$offerId",
            params: { offerId: offer.id },
          }),
      }),
    [currentUser?.role, navigate]
  )

  if (!currentUser) {
    return null
  }

  const hasActiveFilters = Boolean(routeSearch.status)

  return (
    <>
      <PageHeader items={[{ label: "Tawaran Les" }]} />
      <PageContent>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Tawaran Les
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {currentUser.role === "TUTOR"
              ? "Tinjau tawaran siswa yang dikirim Admin kepada Anda."
              : "Pantau seluruh tawaran tutor untuk siswa terverifikasi."}
          </p>
        </div>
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
          getRowId={(offer) => offer.id}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada tawaran yang cocok dengan filter."
              : currentUser.role === "TUTOR"
                ? "Belum ada tawaran untuk Anda."
                : "Belum ada tawaran tutor."
          }
        />
      </PageContent>
    </>
  )
}
