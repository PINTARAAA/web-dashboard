import { useCallback, useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import type { SortingState } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { CreateLessonRequestDialog } from "@/components/lesson-requests/create-lesson-request-dialog"
import { createLessonRequestColumns } from "@/components/lesson-requests/lesson-request-columns"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  lessonRequestStatusLabels,
  lessonRequestTypeLabels,
  lessonRequestsQuery,
  type LessonRequestListParams,
  type LessonRequestSortKey,
  type LessonRequestStatus,
  type LessonRequestType,
} from "@/lib/lesson-requests"
import { sessionQuery } from "@/lib/queries"
import {
  lessonRequestsSearchSchema,
  type LessonRequestsSearch,
} from "@/lib/search"

export const Route = createFileRoute(
  "/_authenticated/dashboard/lesson-requests/"
)({
  validateSearch: lessonRequestsSearchSchema,
  component: LessonRequestsPage,
})

const statusOptions = (
  Object.keys(lessonRequestStatusLabels) as LessonRequestStatus[]
).map((status) => ({
  label: lessonRequestStatusLabels[status],
  value: status,
}))

const typeOptions = (
  Object.keys(lessonRequestTypeLabels) as LessonRequestType[]
).map((type) => ({
  label: lessonRequestTypeLabels[type],
  value: type,
}))

const filterConfigs: DataTableFilterConfig[] = [
  {
    id: "status",
    label: "Status",
    type: "select",
    options: statusOptions,
    allLabel: "Semua status",
  },
  {
    id: "type",
    label: "Jenis permohonan",
    type: "select",
    options: typeOptions,
    allLabel: "Semua jenis",
  },
  {
    id: "createdRange",
    label: "Rentang pengajuan",
    type: "date-range",
    fromId: "createdFrom",
    toId: "createdTo",
    fromLabel: "Diajukan dari tanggal",
    toLabel: "Diajukan sampai tanggal",
  },
]

function isLessonRequestStatus(
  value: string | undefined
): value is LessonRequestStatus {
  return value !== undefined && value in lessonRequestStatusLabels
}

function isLessonRequestType(
  value: string | undefined
): value is LessonRequestType {
  return value !== undefined && value in lessonRequestTypeLabels
}

function LessonRequestsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user
  const [createOpen, setCreateOpen] = useState(false)

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const sortBy = routeSearch.sortBy
  const sortOrder = routeSearch.sortOrder

  const params = useMemo<LessonRequestListParams>(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      status: routeSearch.status,
      type: routeSearch.type,
      createdFrom: routeSearch.createdFrom,
      createdTo: routeSearch.createdTo,
    }),
    [
      page,
      limit,
      sortBy,
      sortOrder,
      routeSearch.status,
      routeSearch.type,
      routeSearch.createdFrom,
      routeSearch.createdTo,
    ]
  )

  const query = useQuery({
    ...lessonRequestsQuery(params),
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<LessonRequestsSearch>, resetPage = true) => {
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

  const sorting = useMemo<SortingState>(
    () => (sortBy ? [{ id: sortBy, desc: sortOrder === "desc" }] : []),
    [sortBy, sortOrder]
  )

  const handleSortingChange = useCallback(
    (next: SortingState) => {
      const first = next[0]
      if (!first) {
        updateSearch({ sortBy: undefined, sortOrder: undefined })
        return
      }
      updateSearch({
        sortBy: first.id as LessonRequestSortKey,
        sortOrder: first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      status: routeSearch.status ?? "",
      type: routeSearch.type ?? "",
      createdFrom: routeSearch.createdFrom ?? "",
      createdTo: routeSearch.createdTo ?? "",
    }),
    [
      routeSearch.status,
      routeSearch.type,
      routeSearch.createdFrom,
      routeSearch.createdTo,
    ]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        status: isLessonRequestStatus(values.status)
          ? values.status
          : undefined,
        type: isLessonRequestType(values.type) ? values.type : undefined,
        createdFrom: values.createdFrom || undefined,
        createdTo: values.createdTo || undefined,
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
      createLessonRequestColumns({
        role: currentUser?.role ?? "PARENT",
        onView: (item) =>
          void navigate({
            to: "/dashboard/lesson-requests/$requestId",
            params: { requestId: item.id },
          }),
      }),
    [currentUser?.role, navigate]
  )

  if (!currentUser) {
    return null
  }

  const canCreate = currentUser.role !== "ADMIN"
  const hasActiveFilters = Boolean(
    routeSearch.status ||
      routeSearch.type ||
      routeSearch.createdFrom ||
      routeSearch.createdTo
  )

  return (
    <>
      <PageHeader items={[{ label: "Permohonan" }]} />
      <PageContent>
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
          features={{ sort: true, filter: true, pagination: true }}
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
          onRowClick={(item) =>
            void navigate({
              to: "/dashboard/lesson-requests/$requestId",
              params: { requestId: item.id },
            })
          }
          toolbarActions={
            canCreate ? (
              <Button onClick={() => setCreateOpen(true)}>
                <PlusIcon data-icon="inline-start" />
                Ajukan Permohonan
              </Button>
            ) : null
          }
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada permohonan yang cocok dengan filter."
              : currentUser.role === "TUTOR"
                ? "Belum ada permohonan untuk slot mengajar Anda."
                : currentUser.role === "PARENT"
                  ? "Belum ada permohonan untuk anak Anda."
                  : "Belum ada permohonan."
          }
        />
      </PageContent>
      {createOpen && canCreate ? (
        <CreateLessonRequestDialog
          role={currentUser.role}
          onClose={() => setCreateOpen(false)}
          onCreated={(detail) => {
            setCreateOpen(false)
            void navigate({
              to: "/dashboard/lesson-requests/$requestId",
              params: { requestId: detail.id },
            })
          }}
        />
      ) : null}
    </>
  )
}
