import { useCallback, useMemo, useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import type { SortingState } from "@tanstack/react-table"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { SubjectDialog } from "@/components/master-data/subject-dialog"
import { createSubjectColumns } from "@/components/master-data/subject-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  educationLevelsQuery,
  subjectsQuery,
  type Subject,
  type SubjectSortKey,
  type SubjectsListParams,
} from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"
import { subjectsSearchSchema, type SubjectsSearch } from "@/lib/search"

export const Route = createFileRoute(
  "/_authenticated/dashboard/master-data/subjects"
)({
  validateSearch: subjectsSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (session.user?.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: SubjectsPage,
})

function SubjectsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null)

  const levelsQuery = useQuery(educationLevelsQuery(false))
  const levels = useMemo(() => levelsQuery.data ?? [], [levelsQuery.data])

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: SubjectSortKey = routeSearch.sortBy ?? "createdAt"
  const sortOrder = routeSearch.sortOrder ?? "desc"
  const isActive =
    routeSearch.isActive === undefined
      ? undefined
      : routeSearch.isActive === "true"

  const params = useMemo<SubjectsListParams>(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      levelId: routeSearch.levelId,
      isActive,
    }),
    [page, limit, search, sortBy, sortOrder, routeSearch.levelId, isActive]
  )

  const query = useQuery({
    ...subjectsQuery(params),
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<SubjectsSearch>, resetPage = true) => {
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
      const isDefault = first.id === "createdAt" && first.desc
      updateSearch({
        sortBy: isDefault ? undefined : (first.id as SubjectSortKey),
        sortOrder: isDefault ? undefined : first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterConfigs = useMemo<DataTableFilterConfig[]>(
    () => [
      {
        id: "levelId",
        label: "Jenjang",
        type: "select",
        options: levels.map((level) => ({
          label: `${level.name} (${level.code})`,
          value: level.id,
        })),
        allLabel: "Semua jenjang",
      },
      {
        id: "isActive",
        label: "Status",
        type: "select",
        options: [
          { label: "Aktif", value: "true" },
          { label: "Nonaktif", value: "false" },
        ],
        allLabel: "Semua status",
      },
    ],
    [levels]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      levelId: routeSearch.levelId ?? "",
      isActive: routeSearch.isActive ?? "",
    }),
    [routeSearch.levelId, routeSearch.isActive]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        levelId: values.levelId || undefined,
        isActive:
          values.isActive === "true" || values.isActive === "false"
            ? values.isActive
            : undefined,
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

  const getRowId = useCallback((subject: Subject) => subject.id, [])

  const columns = useMemo(
    () =>
      createSubjectColumns({
        onEdit: (subject) => {
          setEditingSubject(subject)
          setDialogOpen(true)
        },
      }),
    []
  )

  const hasActiveFilters = Boolean(
    search || routeSearch.levelId || routeSearch.isActive
  )

  return (
    <>
      <PageHeader items={[{ label: "Mata Pelajaran" }]} />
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
          features={{
            search: true,
            sort: true,
            filter: true,
            pagination: true,
          }}
          searchValue={routeSearch.search ?? ""}
          onSearchChange={handleSearchChange}
          searchPlaceholder="Cari kode atau nama mata pelajaran..."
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
          getRowId={getRowId}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada mata pelajaran yang cocok dengan pencarian atau filter."
              : "Belum ada mata pelajaran."
          }
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label="Tambah mata pelajaran"
              onClick={() => {
                setEditingSubject(null)
                setDialogOpen(true)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Tambah mata pelajaran</span>
            </Button>
          }
        />
        {dialogOpen ? (
          <SubjectDialog
            key={editingSubject?.id ?? "create"}
            open
            onOpenChange={setDialogOpen}
            subject={editingSubject}
            levels={levels}
          />
        ) : null}
      </PageContent>
    </>
  )
}
