import type { Column } from "@tanstack/react-table"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react"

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
      className={cn(
        "-ml-2 h-8 text-muted-foreground hover:text-foreground",
        sorted && "text-foreground",
        className
      )}
      onClick={column.getToggleSortingHandler()}
    >
      <span>{title}</span>
      {sorted === "asc" ? (
        <ArrowUpIcon data-icon="inline-end" />
      ) : sorted === "desc" ? (
        <ArrowDownIcon data-icon="inline-end" />
      ) : (
        <ArrowUpDownIcon data-icon="inline-end" />
      )}
    </Button>
  )
}
