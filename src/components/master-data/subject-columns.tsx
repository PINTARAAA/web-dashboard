import { MoreHorizontalIcon, PencilIcon } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Subject } from "@/lib/master-data"

type SubjectColumnActions = {
  onEdit: (subject: Subject) => void
}

export function createSubjectColumns({
  onEdit,
}: SubjectColumnActions): ColumnDef<Subject>[] {
  return [
    {
      accessorKey: "code",
      header: "Kode",
      meta: { title: "Kode", sortable: true },
      cell: ({ row }) => (
        <Badge variant="outline">{row.original.code}</Badge>
      ),
    },
    {
      accessorKey: "name",
      header: "Nama",
      meta: { title: "Nama", sortable: true },
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    },
    {
      id: "levels",
      header: "Jenjang",
      cell: ({ row }) => {
        const levels = row.original.levels
        if (!levels || levels.length === 0) {
          return <span className="text-muted-foreground">-</span>
        }
        return (
          <div className="flex flex-wrap gap-1">
            {levels.map((level) => (
              <Badge key={level.id} variant="secondary">
                {level.code}
              </Badge>
            ))}
          </div>
        )
      },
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
        const subject = row.original

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk ${subject.name}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onEdit(subject)}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]
}
