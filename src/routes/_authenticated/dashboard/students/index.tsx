import { useCallback, useMemo } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import type { SortingState } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { createStudentColumns } from "@/components/students/student-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery } from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"
import { studentsSearchSchema, type StudentsSearch } from "@/lib/search"
import {
  studentsQuery,
  type StudentSortKey,
  type StudentsListParams,
} from "@/lib/students"

export const Route = createFileRoute("/_authenticated/dashboard/students/")({
  validateSearch: studentsSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: StudentsPage,
})

function StudentsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: StudentSortKey | undefined = routeSearch.sortBy
  const sortOrder = routeSearch.sortOrder

  const params = useMemo<StudentsListParams>(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      gradeId: routeSearch.gradeId,
    }),
    [
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      routeSearch.gradeId,
    ]
  )

  const query = useQuery({
    ...studentsQuery(params),
    placeholderData: keepPreviousData,
  })

  const levelsQuery = useQuery(educationLevelsQuery(true))
  const gradeOptions = useMemo(
    () =>
      (levelsQuery.data ?? []).flatMap((level) =>
        [...(level.grades ?? [])]
          .sort(
            (a, b) =>
              a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
          )
          .map((grade) => ({
            value: grade.id,
            label: `${grade.name} - ${level.name}`,
          }))
      ),
    [levelsQuery.data]
  )

  const filterConfigs = useMemo<DataTableFilterConfig[]>(
    () => [
      {
        id: "gradeId",
        label: "Kelas",
        type: "select",
        options: gradeOptions,
        allLabel: "Semua kelas",
      },
    ],
    [gradeOptions]
  )

  const updateSearch = useCallback(
    (updates: Partial<StudentsSearch>, resetPage = true) => {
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
        sortBy: first.id as StudentSortKey,
        sortOrder: first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({ gradeId: routeSearch.gradeId ?? "" }),
    [routeSearch.gradeId]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({ gradeId: values.gradeId || undefined })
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
      createStudentColumns({
        role: currentUser?.role ?? "PARENT",
        onView: (student) =>
          void navigate({
            to: "/dashboard/students/$studentId",
            params: { studentId: student.id },
          }),
        onEdit: (student) =>
          void navigate({
            to: "/dashboard/students/$studentId/edit",
            params: { studentId: student.id },
          }),
        onRegister: (student) =>
          void navigate({
            to: "/dashboard/registrations/new",
            search: { studentId: student.id, mode: "EXISTING" },
          }),
      }),
    [currentUser?.role, navigate]
  )

  if (!currentUser) {
    return null
  }

  const isAdmin = currentUser.role === "ADMIN"
  const hasActiveFilters = Boolean(search || routeSearch.gradeId)

  return (
    <>
      <PageHeader items={[{ label: isAdmin ? "Data Siswa" : "Anak Saya" }]} />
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
          searchPlaceholder="Cari nama atau sekolah siswa..."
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
          getRowId={(student) => student.id}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada siswa yang cocok dengan pencarian atau filter."
              : isAdmin
                ? "Belum ada data siswa."
                : "Belum ada data anak. Tambahkan profil anak terlebih dahulu."
          }
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label={isAdmin ? "Tambah siswa" : "Tambah anak"}
              onClick={() => void navigate({ to: "/dashboard/students/new" })}
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">
                {isAdmin ? "Tambah siswa" : "Tambah anak"}
              </span>
            </Button>
          }
        />
      </PageContent>
    </>
  )
}
