import { MoreHorizontalIcon, PencilIcon, ReceiptIcon, SchoolIcon } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatRupiah } from "@/lib/currency"
import { apiAssetUrl } from "@/lib/http"
import type { EducationLevel } from "@/lib/master-data"

type EducationLevelColumnActions = {
  onEdit: (level: EducationLevel) => void
  onManageGrades: (level: EducationLevel) => void
  onManageTariffs: (level: EducationLevel) => void
}

export function createEducationLevelColumns({
  onEdit,
  onManageGrades,
  onManageTariffs,
}: EducationLevelColumnActions): ColumnDef<EducationLevel>[] {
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
      id: "thumbnail",
      header: "Thumbnail",
      meta: { headerClassName: "w-20" },
      enableGlobalFilter: false,
      cell: ({ row }) => {
        const url = row.original.thumbnailUrl
        return (
          <div className="flex h-10 w-16 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
            {url ? (
              <img
                src={apiAssetUrl(url)}
                alt={`Thumbnail ${row.original.name}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <SchoolIcon className="size-4 text-muted-foreground" />
            )}
          </div>
        )
      },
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
      id: "description",
      header: "Deskripsi",
      enableGlobalFilter: false,
      cell: ({ row }) =>
        row.original.description ? (
          <span className="block max-w-72 truncate text-sm text-muted-foreground">
            {row.original.description}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      id: "grades",
      header: "Kelas",
      cell: ({ row }) => {
        const count = row.original.grades?.length ?? 0
        return count > 0 ? (
          <span>{count} kelas</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      },
    },
    {
      id: "activeTariff",
      header: "Tarif aktif",
      meta: { title: "Tarif aktif", sortable: true },
      accessorFn: (row) => row.activeTariff?.pricePerSession ?? 0,
      enableGlobalFilter: false,
      cell: ({ row }) => {
        const tariff = row.original.activeTariff
        return tariff ? (
          <div className="flex flex-col">
            <span className="font-medium">
              {formatRupiah(tariff.pricePerSession)}
            </span>
            <span className="text-xs text-muted-foreground">
              {tariff.sessionDurationMinutes} menit
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">-</span>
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
        const level = row.original

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk ${level.name}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onEdit(level)}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onManageGrades(level)}>
                  <SchoolIcon />
                  Kelola kelas
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onManageTariffs(level)}>
                  <ReceiptIcon />
                  Kelola tarif
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]
}
