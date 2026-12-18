import { useCallback, useMemo } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import type { SortingState } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { createSessionColumns } from "@/components/sessions/session-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import {
  sessionsSearchSchema,
  type SessionsSearch,
} from "@/lib/search"
import {
  sessionFilterOptionsQuery,
  sessionStatusLabels,
  sessionVerificationStatusLabels,
  sessionsQuery,
  type LessonSessionStatus,
  type SessionListParams,
  type SessionSortKey,
  type SessionVerificationStatus,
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

const verificationStatusOptions = (
  Object.keys(
    sessionVerificationStatusLabels
  ) as SessionVerificationStatus[]
).map((status) => ({
  label: sessionVerificationStatusLabels[status],
  value: status,
}))

function isSessionStatus(
  value: string | undefined
): value is LessonSessionStatus {
  return (
    value === "SCHEDULED" ||
    value === "PENDING_VERIFICATION" ||
    value === "COMPLETED" ||
    value === "ABSENT" ||
    value === "CANCELLED"
  )
}

function isSessionVerificationStatus(
  value: string | undefined
): value is SessionVerificationStatus {
  return value === "PARENT_PENDING" || value === "VERIFIED"
}

function SessionsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user
  const { data: filterOptions } = useQuery(sessionFilterOptionsQuery())

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: SessionSortKey = routeSearch.sortBy ?? "sessionDate"
  const sortOrder = routeSearch.sortOrder ?? "desc"

  const params = useMemo<SessionListParams>(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      status: routeSearch.status,
      dateFrom: routeSearch.dateFrom,
      dateTo: routeSearch.dateTo,
      studentId: routeSearch.studentId,
      tutorId: routeSearch.tutorId,
      subjectId: routeSearch.subjectId,
      verificationStatus: routeSearch.verificationStatus,
    }),
    [
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      routeSearch.status,
      routeSearch.dateFrom,
      routeSearch.dateTo,
      routeSearch.studentId,
      routeSearch.tutorId,
      routeSearch.subjectId,
      routeSearch.verificationStatus,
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

      const isDefault = first.id === "sessionDate" && first.desc
      updateSearch({
        sortBy: isDefault ? undefined : (first.id as SessionSortKey),
        sortOrder: isDefault ? undefined : first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterConfigs = useMemo<DataTableFilterConfig[]>(() => {
    const configs: DataTableFilterConfig[] = [
      {
        id: "status",
        label: "Status",
        type: "select",
        options: statusOptions,
        allLabel: "Semua status",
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

    if (currentUser?.role === "ADMIN") {
      configs.push({
        id: "tutorId",
        label: "Tutor",
        type: "select",
        options: (filterOptions?.tutors ?? []).map((tutor) => ({
          label: tutor.name,
          value: tutor.id,
        })),
        allLabel: "Semua tutor",
      })
    }

    configs.push(
      {
        id: "studentId",
        label: "Siswa",
        type: "select",
        options: (filterOptions?.students ?? []).map((student) => ({
          label: student.name,
          value: student.id,
        })),
        allLabel: "Semua siswa",
      },
      {
        id: "subjectId",
        label: "Mata pelajaran",
        type: "select",
        options: (filterOptions?.subjects ?? []).map((subject) => ({
          label: subject.name,
          value: subject.id,
        })),
        allLabel: "Semua mata pelajaran",
      },
      {
        id: "verificationStatus",
        label: "Status verifikasi",
        type: "select",
        options: verificationStatusOptions,
        allLabel: "Semua status verifikasi",
      }
    )

    return configs
  }, [currentUser?.role, filterOptions])

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      status: routeSearch.status ?? "",
      dateFrom: routeSearch.dateFrom ?? "",
      dateTo: routeSearch.dateTo ?? "",
      studentId: routeSearch.studentId ?? "",
      tutorId: routeSearch.tutorId ?? "",
      subjectId: routeSearch.subjectId ?? "",
      verificationStatus: routeSearch.verificationStatus ?? "",
    }),
    [
      routeSearch.status,
      routeSearch.dateFrom,
      routeSearch.dateTo,
      routeSearch.studentId,
      routeSearch.tutorId,
      routeSearch.subjectId,
      routeSearch.verificationStatus,
    ]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        status: isSessionStatus(values.status) ? values.status : undefined,
        dateFrom: values.dateFrom || undefined,
        dateTo: values.dateTo || undefined,
        studentId: values.studentId || undefined,
        subjectId: values.subjectId || undefined,
        tutorId: values.tutorId || undefined,
        verificationStatus: isSessionVerificationStatus(
          values.verificationStatus
        )
          ? values.verificationStatus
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
    search ||
      routeSearch.status ||
      routeSearch.dateFrom ||
      routeSearch.dateTo ||
      routeSearch.studentId ||
      routeSearch.tutorId ||
      routeSearch.subjectId ||
      routeSearch.verificationStatus
  )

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
          searchPlaceholder="Cari siswa, tutor, mapel, atau materi..."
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
              ? "Tidak ada sesi les yang cocok dengan pencarian atau filter."
              : currentUser.role === "TUTOR"
                ? "Belum ada sesi les untuk Anda."
                : currentUser.role === "PARENT"
                  ? "Belum ada sesi les untuk anak Anda."
                  : "Belum ada sesi les."
          }
        />
      </PageContent>
    </>
  )
}
