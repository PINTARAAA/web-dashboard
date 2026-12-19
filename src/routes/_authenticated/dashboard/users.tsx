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
import { Button } from "@/components/ui/button"
import { CreateUserDialog } from "@/components/users/create-user-dialog"
import { EditUserDialog } from "@/components/users/edit-user-dialog"
import { ResetPasswordDialog } from "@/components/users/reset-password-dialog"
import {
  createUserColumns,
  userRoleLabels,
  userStatusLabels,
} from "@/components/users/user-columns"
import { UserStatusDialog } from "@/components/users/user-status-dialog"
import type { PublicUser, UserRole, UserStatus } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { usersSearchSchema, type UsersSearch } from "@/lib/search"
import { usersQuery, type UserSortKey, type UsersListParams } from "@/lib/users"

export const Route = createFileRoute("/_authenticated/dashboard/users")({
  validateSearch: usersSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (session.user?.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: UsersPage,
})

const roleOptions = (Object.keys(userRoleLabels) as UserRole[]).map((role) => ({
  label: userRoleLabels[role],
  value: role,
}))

const statusOptions = (Object.keys(userStatusLabels) as UserStatus[]).map(
  (status) => ({ label: userStatusLabels[status], value: status })
)

const filterConfigs: DataTableFilterConfig[] = [
  {
    id: "role",
    label: "Peran",
    type: "select",
    options: roleOptions,
    allLabel: "Semua peran",
  },
  {
    id: "status",
    label: "Status",
    type: "select",
    options: statusOptions,
    allLabel: "Semua status",
  },
]

function isUserRole(value: string | undefined): value is UserRole {
  return value === "ADMIN" || value === "TUTOR" || value === "PARENT"
}

function isUserStatus(value: string | undefined): value is UserStatus {
  return value === "ACTIVE" || value === "SUSPENDED"
}

function UsersPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const currentUser = session.user

  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<PublicUser | null>(null)
  const [resetTarget, setResetTarget] = useState<PublicUser | null>(null)
  const [statusTarget, setStatusTarget] = useState<PublicUser | null>(null)

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const search = routeSearch.search?.trim() || undefined
  const sortBy: UserSortKey | undefined = routeSearch.sortBy
  const sortOrder = routeSearch.sortOrder

  const params = useMemo<UsersListParams>(
    () => ({
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      role: routeSearch.role,
      status: routeSearch.status,
    }),
    [
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      routeSearch.role,
      routeSearch.status,
    ]
  )

  const query = useQuery({
    ...usersQuery(params),
    placeholderData: keepPreviousData,
  })

  const updateSearch = useCallback(
    (updates: Partial<UsersSearch>, resetPage = true) => {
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
    () =>
      sortBy ? [{ id: sortBy, desc: sortOrder === "desc" }] : [],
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
        sortBy: first.id as UserSortKey,
        sortOrder: first.desc ? "desc" : "asc",
      })
    },
    [updateSearch]
  )

  const filterValues = useMemo<DataTableFilterValues>(
    () => ({
      role: routeSearch.role ?? "",
      status: routeSearch.status ?? "",
    }),
    [routeSearch.role, routeSearch.status]
  )

  const handleFilterValuesChange = useCallback(
    (values: DataTableFilterValues) => {
      updateSearch({
        role: isUserRole(values.role) ? values.role : undefined,
        status: isUserStatus(values.status) ? values.status : undefined,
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
      createUserColumns({
        currentUserId: currentUser?.id ?? "",
        onEdit: setEditTarget,
        onResetPassword: setResetTarget,
        onToggleStatus: setStatusTarget,
      }),
    [currentUser?.id]
  )

  if (!currentUser) {
    return null
  }

  const hasActiveFilters = Boolean(
    search || routeSearch.role || routeSearch.status
  )

  return (
    <>
      <PageHeader items={[{ label: "Akun & Akses" }]} />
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
          searchPlaceholder="Cari nama, email, atau telepon..."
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
          getRowId={(user) => user.id}
          emptyMessage={
            hasActiveFilters
              ? "Tidak ada pengguna yang cocok dengan pencarian atau filter."
              : "Belum ada pengguna."
          }
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label="Tambah pengguna"
              onClick={() => setCreateOpen(true)}
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Tambah pengguna</span>
            </Button>
          }
        />
        {createOpen ? (
          <CreateUserDialog open onOpenChange={setCreateOpen} />
        ) : null}
        {editTarget ? (
          <EditUserDialog
            key={editTarget.id}
            user={editTarget}
            onOpenChange={(open) => {
              if (!open) {
                setEditTarget(null)
              }
            }}
          />
        ) : null}
        {resetTarget ? (
          <ResetPasswordDialog
            user={resetTarget}
            onOpenChange={(open) => {
              if (!open) {
                setResetTarget(null)
              }
            }}
          />
        ) : null}
        <UserStatusDialog
          user={statusTarget}
          onClose={() => setStatusTarget(null)}
        />
      </PageContent>
    </>
  )
}
