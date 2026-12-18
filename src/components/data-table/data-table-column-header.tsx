import type { Column } from "@tanstack/react-table"
import {
  ChevronDownIcon,
  ChevronsUpDownIcon,
  ChevronUpIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "cn"

export function DataTableColumnHeader<TData>({
  column,
  title,
  sortable = true,
  className,
}: {
  column: Column<TData, unknown>
  title: string
  sortable?: boolean
  className?: string
}) {
  if (!sortable || !column.getCanSort()) {
    return <span className={className}>{title}</span>
  }

  const sorted = column.getIsSorted()

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("-ml-2 h-8 text-foreground", className)}
      onClick={column.getToggleSortingHandler()}
    >
      <span>{title}</span>
      {sorted === "asc" ? (
        <ChevronUpIcon data-icon="inline-end" />
      ) : sorted === "desc" ? (
        <ChevronDownIcon data-icon="inline-end" />
      ) : (
        <ChevronsUpDownIcon
          data-icon="inline-end"
          className="text-muted-foreground"
        />
      )}
    </Button>
  )
}
