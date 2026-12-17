import { useCallback, useMemo } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import type { SortingState } from "@tanstack/react-table"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { createTutorColumns } from "@/components/tutors/tutor-columns"
import { Button, buttonVariants } from "@/components/ui/button"
import type { UserStatus } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery, subjectsQuery } from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"
import { tutorsSearchSchema, type TutorsSearch } from "@/lib/search"
import {
  tutorStatusLabels,
  tutorsQuery,
  type TutorListParams,
  type TutorSortKey,
} from "@/lib/tutors"

export const Route = createFileRoute("/_authenticated/dashboard/tutors/")({
  validateSearch: tutorsSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (session.user?.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: TutorsPage,
})

const statusOptions = (Object.keys(tutorStatusLabels) as UserStatus[]).map(
  (status) => ({
    label: tutorStatusLabels[status],
    value: status,
  })
)

function isUserStatus(value: string | undefined): value is UserStatus {
  return value === "ACTIVE" || value === "SUSPENDED"
}

function TutorsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: TutorSortKey = routeSearch.sortBy ?? "createdAt"
  const sortOrder = routeSearch.sortOrder ?? "desc"

  const params = useMemo<TutorListParams>(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      subjectId: routeSearch.subjectId,
      levelId: routeSearch.levelId,
      status: routeSearch.status,
    }),
    [
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      routeSearch.subjectId,
      routeSearch.levelId,
      routeSearch.status,
    ]
  )

  const query = useQuery({
    ...tutorsQuery(params),
    placeholderData: keepPreviousData,
  })

  const levelsQuery = useQuery(educationLevelsQuery())
  const subjectsQueryResult = useQuery(
    subjectsQuery({
      page: 1,
      limit: 100,
      sortBy: "name",
      sortOrder: "asc",
    })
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
      {
        id: "levelId",
        label: "Jenjang",
        type: "select",
        options: (levelsQuery.data ?? [])
          .slice()
          .sort(
            (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
          )
          .map((level) => ({
            label: `${level.name} (${level.code})`,
            value: level.id,
          })),
        allLabel: "Semua jenjang",
      },
      {
        id: "subjectId",
        label: "Mata Pelajaran",
        type: "select",
        options: (subjectsQueryResult.data?.data ?? []).map((subject) => ({
          label: subject.name,
          value: subject.id,
        })),
        allLabel: "Semua mapel",
      },
    ],
    [levelsQuery.data, subjectsQueryResult.data]
  )

  const updateSearch = useCallback(
    (updates: Partial<TutorsSearch>, resetPage = true) => {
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
        sortBy: isDefault ? undefined : (first.id as TutorSortKey),
        sortOrder: isDefault ? undefined : first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      status: routeSearch.status ?? "",
      levelId: routeSearch.levelId ?? "",
      subjectId: routeSearch.subjectId ?? "",
    }),
    [routeSearch.status, routeSearch.levelId, routeSearch.subjectId]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        status: isUserStatus(values.status) ? values.status : undefined,
        levelId: values.levelId || undefined,
        subjectId: values.subjectId || undefined,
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
      createTutorColumns({
        onView: (tutor) =>
          void navigate({
            to: "/dashboard/tutors/$tutorId",
            params: { tutorId: tutor.userId },
          }),
      }),
    [navigate]
  )

  if (!currentUser) {
    return null
  }

  const hasActiveFilters = Boolean(
    search || routeSearch.status || routeSearch.levelId || routeSearch.subjectId
  )

  return (
    <>
      <PageHeader items={[{ label: "Tutor" }]} />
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
          searchPlaceholder="Cari nama, email, atau telepon tutor..."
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
          getRowId={(tutor) => tutor.userId}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada tutor yang cocok dengan pencarian atau filter."
              : "Belum ada tutor. Tambahkan akun tutor melalui halaman Pengguna."
          }
          toolbarActions={
            <Link
              to="/dashboard/users"
              search={{ role: "TUTOR" }}
              className={buttonVariants({ size: "sm" })}
            >
              <PlusIcon data-icon="inline-start" />
              Tambah tutor
            </Link>
          }
        />
      </PageContent>
    </>
  )
}
