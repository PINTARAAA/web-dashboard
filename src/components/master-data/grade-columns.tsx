import {
  BanIcon,
  CheckIcon,
  MoreHorizontalIcon,
  PencilIcon,
} from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Grade } from "@/lib/master-data"

type GradeColumnActions = {
  onEdit: (grade: Grade) => void
  onToggleActive: (grade: Grade) => void
}

export function createGradeColumns({
  onEdit,
  onToggleActive,
}: GradeColumnActions): ColumnDef<Grade>[] {
  return [
    {
      accessorKey: "name",
      header: "Nama",
      meta: { title: "Nama", sortable: true },
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      meta: { title: "Status", sortable: true },
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? "secondary" : "destructive"}>
          {row.original.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const grade = row.original

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk ${grade.name}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onEdit(grade)}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onToggleActive(grade)}>
                  {grade.isActive ? <BanIcon /> : <CheckIcon />}
                  {grade.isActive ? "Nonaktifkan" : "Aktifkan"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]
}
