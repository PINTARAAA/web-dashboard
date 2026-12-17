import { MoreHorizontalIcon, PencilIcon } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatRupiah } from "@/lib/currency"
import type { EducationLevelTariff } from "@/lib/master-data"

type TariffColumnActions = {
  onEdit: (tariff: EducationLevelTariff) => void
}

export function createTariffColumns({
  onEdit,
}: TariffColumnActions): ColumnDef<EducationLevelTariff>[] {
  return [
    {
      accessorKey: "pricePerSession",
      header: "Harga per sesi",
      meta: { title: "Harga per sesi", sortable: true },
      cell: ({ row }) => (
        <span className="font-medium">
          {formatRupiah(row.original.pricePerSession)}
        </span>
      ),
    },
    {
      accessorKey: "tutorFee",
      header: "Honor tutor",
      meta: { title: "Honor tutor", sortable: true },
      cell: ({ row }) => formatRupiah(row.original.tutorFee),
    },
    {
      accessorKey: "institutionFee",
      header: "Bagian institusi",
      meta: { title: "Bagian institusi", sortable: true },
      cell: ({ row }) =>
        formatRupiah(row.original.institutionFee),
    },
    {
      accessorKey: "sessionDurationMinutes",
      header: "Durasi",
      meta: { title: "Durasi", sortable: true },
      cell: ({ row }) => `${row.original.sessionDurationMinutes} menit`,
    },
    {
      accessorKey: "effectiveFrom",
      header: "Berlaku sejak",
      meta: { title: "Berlaku sejak", sortable: true },
    },
    {
      id: "actions",
      header: "Aksi",
      meta: { headerClassName: "text-right", className: "text-right" },
      cell: ({ row }) => {
        const tariff = row.original

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Aksi untuk tarif ${tariff.effectiveFrom}`}
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-auto whitespace-nowrap"
              >
                <DropdownMenuItem onClick={() => onEdit(tariff)}>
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
