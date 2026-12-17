import { useCallback, useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"

import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { createSessionColumns } from "@/components/sessions/session-columns"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import {
  sessionsSearchSchema,
  type SessionsSearch,
} from "@/lib/search"
import {
  sessionStatusLabels,
  sessionsQuery,
  type LessonSessionStatus,
  type SessionListParams,
} from "@/lib/sessions"

export const Route = createFileRoute("/_authenticated/dashboard/sessions/")({
  validateSearch: sessionsSearchSchema,
  component: SessionsPage,
})

const statusOptions = (
  Object.keys(sessionStatusLabels) as LessonSessionStatus[]
).map((status) => ({
  label: sessionStatusLabels[status],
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

function isSessionStatus(value: string | undefined): value is LessonSessionStatus {
  return (
    value === "SCHEDULED" ||
    value === "COMPLETED" ||
    value === "ABSENT" ||
    value === "CANCELLED"
  )
}

function SessionsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const [dateFromInput, setDateFromInput] = useState(
    routeSearch.dateFrom ?? ""
  )
  const [dateToInput, setDateToInput] = useState(routeSearch.dateTo ?? "")
  const [dateError, setDateError] = useState<string | null>(null)

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20

  const params = useMemo<SessionListParams>(
    () => ({
      page,
      limit,
      status: routeSearch.status,
      dateFrom: routeSearch.dateFrom,
      dateTo: routeSearch.dateTo,
      studentId: routeSearch.studentId,
    }),
    [
      page,
      limit,
      routeSearch.status,
      routeSearch.dateFrom,
      routeSearch.dateTo,
      routeSearch.studentId,
    ]
  )

  const query = useQuery({
    ...sessionsQuery(params),
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<SessionsSearch>, resetPage = true) => {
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
        status: isSessionStatus(values.status) ? values.status : undefined,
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
      createSessionColumns({
        role: currentUser?.role ?? "PARENT",
        onView: (item) =>
          void navigate({
            to: "/dashboard/sessions/$sessionId",
            params: { sessionId: item.id },
          }),
      }),
    [currentUser?.role, navigate]
  )

  if (!currentUser) {
    return null
  }

  const hasActiveFilters = Boolean(
    routeSearch.status || routeSearch.dateFrom || routeSearch.dateTo
  )

  function applyDateFilter() {
    setDateError(null)
    if (dateFromInput && dateToInput && dateFromInput > dateToInput) {
      setDateError("Tanggal mulai tidak boleh setelah tanggal akhir.")
      return
    }
    updateSearch({
      dateFrom: dateFromInput || undefined,
      dateTo: dateToInput || undefined,
    })
  }

  function resetDateFilter() {
    setDateError(null)
    setDateFromInput("")
    setDateToInput("")
    updateSearch({ dateFrom: undefined, dateTo: undefined })
  }

  return (
    <>
      <PageHeader items={[{ label: "Sesi Les" }]} />
      <PageContent>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Sesi Les</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {currentUser.role === "ADMIN"
                ? "Kelola jadwal, absensi, dan tagihan seluruh sesi les."
                : currentUser.role === "TUTOR"
                  ? "Lihat jadwal mengajar dan catat kehadiran sesi Anda."
                  : "Pantau jadwal dan tagihan sesi les anak Anda."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-md border p-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="date-from" className="text-xs text-muted-foreground">
              Dari tanggal
            </label>
            <Input
              id="date-from"
              type="date"
              value={dateFromInput}
              onChange={(event) => setDateFromInput(event.target.value)}
              className="w-40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="date-to" className="text-xs text-muted-foreground">
              Sampai tanggal
            </label>
            <Input
              id="date-to"
              type="date"
              value={dateToInput}
              onChange={(event) => setDateToInput(event.target.value)}
              className="w-40"
            />
          </div>
          <Button variant="outline" onClick={applyDateFilter}>
            Terapkan
          </Button>
          {routeSearch.dateFrom || routeSearch.dateTo ? (
            <Button variant="ghost" onClick={resetDateFilter}>
              Reset
            </Button>
          ) : null}
        </div>
        {dateError ? <FieldError>{dateError}</FieldError> : null}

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
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada sesi les yang cocok dengan filter."
              : currentUser.role === "TUTOR"
                ? "Belum ada sesi les untuk Anda."
                : currentUser.role === "PARENT"
                  ? "Belum ada sesi les untuk anak Anda."
                  : "Belum ada sesi les."
          }
          toolbarActions={
            currentUser.role === "ADMIN" || currentUser.role === "TUTOR" ? (
              <Button
                size="icon"
                className="sm:w-auto sm:gap-1.5 sm:px-2.5"
                aria-label="Buat sesi les"
                render={<Link to="/dashboard/sessions/new" />}
              >
                <PlusIcon data-icon="inline-start" />
                <span className="hidden sm:inline">Buat sesi</span>
              </Button>
            ) : null
          }
        />
      </PageContent>
    </>
  )
}
