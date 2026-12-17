import { useMemo, useState, type ReactNode } from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { DataTablePagination } from "@/components/data-table/data-table-pagination"
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar"
import type {
  DataTableFeatures,
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "cn"

export type DataTableProps<TData> = {
  columns: ColumnDef<TData, unknown>[]
  data: TData[]
  features?: DataTableFeatures
  manual?: boolean
  loading?: boolean
  emptyMessage?: string
  toolbarActions?: ReactNode
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  filterConfigs?: DataTableFilterConfig[]
  filterValues?: DataTableFilterValues
  onFilterValuesChange?: (values: DataTableFilterValues) => void
  page?: number
  pageSize?: number
  total?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  getRowId?: (row: TData) => string
}

export function DataTable<TData>({
  columns,
  data,
  features = {},
  manual = false,
  loading = false,
  emptyMessage = "Tidak ada data.",
  toolbarActions,
  searchValue: searchValueProp,
  onSearchChange,
  searchPlaceholder = "Cari...",
  sorting: sortingProp,
  onSortingChange,
  filterConfigs = [],
  filterValues: filterValuesProp,
  onFilterValuesChange,
  page: pageProp,
  pageSize: pageSizeProp,
  total,
  onPageChange,
  onPageSizeChange,
  getRowId,
}: DataTableProps<TData>) {
  const searchEnabled = features.search ?? false
  const sortEnabled = features.sort ?? false
  const filterEnabled = (features.filter ?? false) && filterConfigs.length > 0
  const paginationEnabled = features.pagination ?? false

  const [internalSearch, setInternalSearch] = useState("")
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [internalFilterValues, setInternalFilterValues] =
    useState<DataTableFilterValues>({})
  const [internalPagination, setInternalPagination] = useState<PaginationState>(
    { pageIndex: 0, pageSize: 10 }
  )

  const searchValue = searchValueProp ?? internalSearch
  const sorting = sortingProp ?? internalSorting
  const filterValues = filterValuesProp ?? internalFilterValues
  const currentPage = pageProp ?? internalPagination.pageIndex + 1
  const currentPageSize = pageSizeProp ?? internalPagination.pageSize

  const columnFilters = useMemo<ColumnFiltersState>(
    () =>
      Object.entries(filterValues)
        .filter(([, value]) => value !== "")
        .map(([id, value]) => ({ id, value })),
    [filterValues]
  )

  function resetClientPage() {
    if (!manual) {
      setInternalPagination((previous) => ({ ...previous, pageIndex: 0 }))
    }
  }

  function handleSearchChange(value: string) {
    if (onSearchChange) {
      onSearchChange(value)
      return
    }
    setInternalSearch(value)
    resetClientPage()
  }

  function handleSortingChange(updater: Updater<SortingState>) {
    const next = typeof updater === "function" ? updater(sorting) : updater
    if (onSortingChange) {
      onSortingChange(next)
      return
    }
    setInternalSorting(next)
    resetClientPage()
  }

  function handleFilterValuesChange(values: DataTableFilterValues) {
    if (onFilterValuesChange) {
      onFilterValuesChange(values)
      return
    }
    setInternalFilterValues(values)
    resetClientPage()
  }

  function handlePageChange(nextPage: number) {
    if (onPageChange) {
      onPageChange(nextPage)
      return
    }
    setInternalPagination((previous) => ({
      ...previous,
      pageIndex: nextPage - 1,
    }))
  }

  function handlePageSizeChange(nextPageSize: number) {
    if (onPageSizeChange) {
      onPageSizeChange(nextPageSize)
      return
    }
    setInternalPagination({ pageIndex: 0, pageSize: nextPageSize })
  }

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter: searchValue,
      columnFilters: filterEnabled ? columnFilters : [],
      pagination: { pageIndex: currentPage - 1, pageSize: currentPageSize },
    },
    enableSorting: sortEnabled,
    enableSortingRemoval: false,
    enableGlobalFilter: searchEnabled,
    enableColumnFilters: filterEnabled,
    manualPagination: manual,
    manualSorting: manual,
    manualFiltering: manual,
    pageCount: manual
      ? Math.max(1, Math.ceil((total ?? data.length) / currentPageSize))
      : undefined,
    onSortingChange: handleSortingChange,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: manual ? undefined : getFilteredRowModel(),
    getSortedRowModel: manual ? undefined : getSortedRowModel(),
    getPaginationRowModel: manual ? undefined : getPaginationRowModel(),
    getRowId,
  })

  const rows = table.getRowModel().rows
  const resolvedTotal = manual
    ? (total ?? data.length)
    : table.getFilteredRowModel().rows.length

  return (
    <div className="flex flex-col gap-4">
      <DataTableToolbar
        searchEnabled={searchEnabled}
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={searchPlaceholder}
        filterConfigs={filterEnabled ? filterConfigs : []}
        filterValues={filterValues}
        onFilterValuesChange={handleFilterValuesChange}
        actions={toolbarActions}
      />
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta
                  const canSort = sortEnabled && meta?.sortable === true

                  return (
                    <TableHead
                      key={header.id}
                      className={meta?.headerClassName}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <DataTableColumnHeader
                          column={header.column}
                          title={meta?.title ?? header.column.id}
                        />
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody
            className={cn(
              loading && rows.length > 0 && "opacity-60 transition-opacity"
            )}
          >
            {loading && rows.length === 0 ? (
              Array.from({ length: 5 }).map((_, rowIndex) => (
                <TableRow key={rowIndex}>
                  {columns.map((_, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-4 w-full max-w-32" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {paginationEnabled ? (
        <DataTablePagination
          page={currentPage}
          pageSize={currentPageSize}
          total={resolvedTotal}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      ) : null}
    </div>
  )
}
