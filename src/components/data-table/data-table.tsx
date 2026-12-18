import { useMemo, useState, type ReactNode } from "react"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVerticalIcon } from "lucide-react"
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
  type Row,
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
import { Button } from "@/components/ui/button"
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
  onRowClick?: (row: TData) => void
  onReorder?: (orderedIds: string[]) => void
}

function SortableRow<TData>({
  row,
  dragEnabled,
  dragDisabled,
  onRowClick,
}: {
  row: Row<TData>
  dragEnabled: boolean
  dragDisabled: boolean
  onRowClick?: (row: TData) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id, disabled: dragDisabled })

  return (
    <TableRow
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        isDragging && "relative z-10 bg-muted",
        onRowClick && "cursor-pointer"
      )}
      onClick={
        onRowClick
          ? (event) => {
              const target = event.target as HTMLElement
              if (target.closest("button, a, input, select, textarea")) {
                return
              }
              onRowClick(row.original)
            }
          : undefined
      }
    >
      {dragEnabled ? (
        <TableCell className="w-8 pr-0">
          <Button
            variant="ghost"
            size="icon-sm"
            className="cursor-grab touch-none active:cursor-grabbing"
            aria-label="Ubah urutan"
            disabled={dragDisabled}
            {...attributes}
            {...listeners}
          >
            <GripVerticalIcon />
          </Button>
        </TableCell>
      ) : null}
      {row.getVisibleCells().map((cell) => (
        <TableCell
          key={cell.id}
          className={cell.column.columnDef.meta?.className}
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  )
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
  onRowClick,
  onReorder,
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

  const columnFilterIds = useMemo(() => {
    const ids = new Set<string>()
    for (const column of columns) {
      if (column.id) {
        ids.add(column.id)
        continue
      }
      const accessorKey = (column as { accessorKey?: unknown }).accessorKey
      if (typeof accessorKey === "string") {
        ids.add(accessorKey)
      }
    }
    return ids
  }, [columns])

  const columnFilters = useMemo<ColumnFiltersState>(
    () =>
      Object.entries(filterValues)
        .filter(([id, value]) => value !== "" && columnFilterIds.has(id))
        .map(([id, value]) => ({ id, value })),
    [filterValues, columnFilterIds]
  )

  const paginationState = useMemo(
    () => ({ pageIndex: currentPage - 1, pageSize: currentPageSize }),
    [currentPage, currentPageSize]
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
      pagination: paginationState,
    },
    enableSorting: sortEnabled,
    enableSortingRemoval: false,
    enableGlobalFilter: searchEnabled,
    enableColumnFilters: filterEnabled,
    manualPagination: manual,
    manualSorting: manual,
    manualFiltering: manual,
    autoResetPageIndex: false,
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

  const dragEnabled = Boolean(onReorder)
  const dragDisabled =
    !dragEnabled ||
    loading ||
    searchValue.trim() !== "" ||
    sorting.length > 0 ||
    (filterEnabled && columnFilters.length > 0)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id || !onReorder) {
      return
    }
    const visibleIds = rows.map((row) => row.id)
    const oldIndex = visibleIds.indexOf(String(active.id))
    const newIndex = visibleIds.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) {
      return
    }
    const reorderedVisible = arrayMove(visibleIds, oldIndex, newIndex)
    const allIds = data.map((item, index) => getRowId?.(item) ?? String(index))
    if (visibleIds.length === allIds.length) {
      onReorder(reorderedVisible)
      return
    }
    const visibleSet = new Set(visibleIds)
    let cursor = 0
    const nextIds = allIds.map((id) =>
      visibleSet.has(id) ? reorderedVisible[cursor++] : id
    )
    onReorder(nextIds)
  }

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
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {dragEnabled ? (
                  <TableHead className="w-8">
                    <span className="sr-only">Ubah urutan</span>
                  </TableHead>
                ) : null}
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
                  {dragEnabled ? (
                    <TableCell>
                      <Skeleton className="size-6" />
                    </TableCell>
                  ) : null}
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
                  colSpan={columns.length + (dragEnabled ? 1 : 0)}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              <SortableContext
                items={rows.map((row) => row.id)}
                strategy={verticalListSortingStrategy}
              >
                {rows.map((row) => (
                  <SortableRow
                    key={row.id}
                    row={row}
                    dragEnabled={dragEnabled}
                    dragDisabled={dragDisabled}
                    onRowClick={onRowClick}
                  />
                ))}
              </SortableContext>
            )}
          </TableBody>
        </Table>
        </DndContext>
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
