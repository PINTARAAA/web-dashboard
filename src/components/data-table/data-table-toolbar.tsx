import { useEffect, useState, type ReactNode } from "react"
import { SearchIcon, XIcon } from "lucide-react"

import { DataTableFilterSheet } from "@/components/data-table/data-table-filter-sheet"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

function DataTableSearch({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  const [input, setInput] = useState(value)
  const [previousValue, setPreviousValue] = useState(value)

  if (value !== previousValue) {
    setPreviousValue(value)
    setInput(value)
  }

  useEffect(() => {
    if (input === value) {
      return undefined
    }

    const timeout = window.setTimeout(() => {
      onChange(input)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [input, value, onChange])

  return (
    <InputGroup className="w-full min-w-0 flex-1 sm:max-w-xs">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        value={input}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setInput(event.target.value)}
      />
      {input ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Hapus pencarian"
            onClick={() => setInput("")}
          >
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  )
}

export function DataTableToolbar({
  searchEnabled,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filterConfigs,
  filterValues,
  onFilterValuesChange,
  actions,
}: {
  searchEnabled: boolean
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  filterConfigs: DataTableFilterConfig[]
  filterValues: DataTableFilterValues
  onFilterValuesChange: (values: DataTableFilterValues) => void
  actions?: ReactNode
}) {
  const filterEnabled = filterConfigs.length > 0

  if (!searchEnabled && !filterEnabled && !actions) {
    return null
  }

  return (
    <div className="flex items-center gap-2 sm:justify-between">
      {searchEnabled ? (
        <DataTableSearch
          value={searchValue}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
        />
      ) : null}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {filterEnabled ? (
          <DataTableFilterSheet
            configs={filterConfigs}
            values={filterValues}
            onApply={onFilterValuesChange}
          />
        ) : null}
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  )
}
