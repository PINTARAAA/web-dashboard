import { useCallback, useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import type { SortingState } from "@tanstack/react-table"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTable } from "@/components/data-table/data-table"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import {
  RejectRegistrationDialog,
  ResubmitRegistrationDialog,
  VerifyRegistrationDialog,
  type RegistrationDialogTarget,
} from "@/components/registrations/registration-dialogs"
import { createRegistrationColumns } from "@/components/registrations/registration-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery } from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"
import {
  registrationWorkflowStatusLabels,
  registrationsQuery,
  type RegistrationListParams,
  type RegistrationSortKey,
  type RegistrationWorkflowStatus,
} from "@/lib/registrations"
import {
  registrationsSearchSchema,
  type RegistrationsSearch,
} from "@/lib/search"

export const Route = createFileRoute("/_authenticated/dashboard/registrations/")({
  validateSearch: registrationsSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: RegistrationsPage,
})

const statusOptions = (
  Object.keys(registrationWorkflowStatusLabels) as RegistrationWorkflowStatus[]
).map((status) => ({
  label: registrationWorkflowStatusLabels[status],
  value: status,
}))

function isRegistrationWorkflowStatus(
  value: string | undefined
): value is RegistrationWorkflowStatus {
  return (
    value === "PENDING_VERIFICATION" ||
    value === "TUTOR_OFFERING" ||
    value === "COMPLETED" ||
    value === "REJECTED"
  )
}

function RegistrationsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const [verifyTarget, setVerifyTarget] =
    useState<RegistrationDialogTarget | null>(null)
  const [rejectTarget, setRejectTarget] =
    useState<RegistrationDialogTarget | null>(null)
  const [resubmitTarget, setResubmitTarget] =
    useState<RegistrationDialogTarget | null>(null)

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: RegistrationSortKey = routeSearch.sortBy ?? "createdAt"
  const sortOrder = routeSearch.sortOrder ?? "desc"

  const params = useMemo<RegistrationListParams>(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      workflowStatus: routeSearch.workflowStatus,
      gradeId: routeSearch.gradeId,
    }),
    [
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      routeSearch.workflowStatus,
      routeSearch.gradeId,
    ]
  )

  const query = useQuery({
    ...registrationsQuery(params),
    placeholderData: keepPreviousData,
  })

  const levelsQuery = useQuery(educationLevelsQuery(true))
  const gradeOptions = useMemo(() => {
    return (levelsQuery.data ?? []).flatMap((level) =>
      [...(level.grades ?? [])]
        .sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
        )
        .map((grade) => ({
          value: grade.id,
          label: `${grade.name} - ${level.name}`,
        }))
    )
  }, [levelsQuery.data])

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
    (updates: Partial<RegistrationsSearch>, resetPage = true) => {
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
        sortBy: isDefault ? undefined : (first.id as RegistrationSortKey),
        sortOrder: isDefault ? undefined : first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      status: routeSearch.workflowStatus ?? "",
      gradeId: routeSearch.gradeId ?? "",
    }),
    [routeSearch.workflowStatus, routeSearch.gradeId]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        workflowStatus: isRegistrationWorkflowStatus(values.status)
          ? values.status
          : undefined,
        gradeId: values.gradeId || undefined,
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
      createRegistrationColumns({
        role: currentUser?.role ?? "PARENT",
        onView: (registration) =>
          void navigate({
            to: "/dashboard/registrations/$registrationId",
            params: { registrationId: registration.id },
          }),
        onEdit: (registration) =>
          void navigate({
            to: "/dashboard/registrations/$registrationId/edit",
            params: { registrationId: registration.id },
          }),
        onVerify: (registration) =>
          setVerifyTarget({
            id: registration.id,
            studentName: registration.studentName,
          }),
        onReject: (registration) =>
          setRejectTarget({
            id: registration.id,
            studentName: registration.studentName,
          }),
        onResubmit: (registration) =>
          setResubmitTarget({
            id: registration.id,
            studentName: registration.studentName,
          }),
      }),
    [currentUser?.role, navigate]
  )

  if (!currentUser) {
    return null
  }

  const hasActiveFilters = Boolean(
    search || routeSearch.workflowStatus || routeSearch.gradeId
  )

  return (
    <>
      <PageHeader items={[{ label: "Pendaftaran Siswa" }]} />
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
          searchPlaceholder="Cari nama siswa..."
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
          getRowId={(registration) => registration.id}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada pendaftaran yang cocok dengan pencarian atau filter."
              : currentUser.role === "PARENT"
                ? "Belum ada pendaftaran siswa. Daftarkan anak Anda terlebih dahulu."
                : "Belum ada pendaftaran siswa."
          }
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label="Daftarkan siswa"
              onClick={() =>
                void navigate({ to: "/dashboard/registrations/new" })
              }
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Daftarkan siswa</span>
            </Button>
          }
        />
        {verifyTarget ? (
          <VerifyRegistrationDialog
            registration={verifyTarget}
            onClose={() => setVerifyTarget(null)}
          />
        ) : null}
        {rejectTarget ? (
          <RejectRegistrationDialog
            registration={rejectTarget}
            onClose={() => setRejectTarget(null)}
          />
        ) : null}
        {resubmitTarget ? (
          <ResubmitRegistrationDialog
            registration={resubmitTarget}
            onClose={() => setResubmitTarget(null)}
          />
        ) : null}
      </PageContent>
    </>
  )
}
