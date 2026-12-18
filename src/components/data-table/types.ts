import type { RowData } from "@tanstack/react-table"

export type DataTableFeatures = {
  search?: boolean
  sort?: boolean
  filter?: boolean
  pagination?: boolean
}

export type DataTableFilterOption = {
  label: string
  value: string
}

export type DataTableSelectFilterConfig = {
  id: string
  label: string
  type: "select"
  options: DataTableFilterOption[]
  placeholder?: string
  allLabel?: string
}

export type DataTableDateRangeFilterConfig = {
  id: string
  label: string
  type: "date-range"
  fromId: string
  toId: string
  fromLabel?: string
  toLabel?: string
}

export type DataTableMonthFilterConfig = {
  id: string
  label: string
  type: "month"
  placeholder?: string
}

export type DataTableFilterConfig =
  | DataTableSelectFilterConfig
  | DataTableDateRangeFilterConfig
  | DataTableMonthFilterConfig

export type DataTableFilterValues = Record<string, string>

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    title?: string
    sortable?: boolean
    sortKey?: string
    className?: string
    headerClassName?: string
  }
}
