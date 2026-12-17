import { useCallback, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTable } from "@/components/data-table/data-table"
import { TariffDialog } from "@/components/master-data/tariff-dialog"
import { createTariffColumns } from "@/components/master-data/tariff-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  educationLevelsQuery,
  tariffsQuery,
  type EducationLevelTariff,
} from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute(
  "/_authenticated/dashboard/master-data/education-levels/$levelId/tariffs"
)({
  beforeLoad: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (session.user?.role !== "ADMIN") {
      throw redirect({ to: "/dashboard" })
    }

    const levels = await context.queryClient.ensureQueryData(
      educationLevelsQuery(true)
    )
    const level = levels.find((item) => item.id === params.levelId)

    if (!level) {
      throw redirect({ to: "/dashboard/master-data/education-levels" })
    }
  },
  component: LevelTariffsPage,
})

function LevelTariffsPage() {
  const { levelId } = Route.useParams()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTariff, setEditingTariff] =
    useState<EducationLevelTariff | null>(null)

  const levelsQuery = useQuery(educationLevelsQuery(true))
  const level = levelsQuery.data?.find((item) => item.id === levelId)

  const query = useQuery(tariffsQuery(levelId))
  const tariffs = useMemo(
    () =>
      [...(query.data?.data ?? [])].sort(
        (a, b) =>
          b.effectiveFrom.localeCompare(a.effectiveFrom) ||
          b.createdAt.localeCompare(a.createdAt)
      ),
    [query.data]
  )

  const getRowId = useCallback(
    (tariff: EducationLevelTariff) => tariff.id,
    []
  )

  const columns = useMemo(
    () =>
      createTariffColumns({
        onEdit: (tariff) => {
          setEditingTariff(tariff)
          setDialogOpen(true)
        },
      }),
    []
  )

  if (!level) {
    return null
  }

  return (
    <>
      <PageHeader
        items={[
          {
            label: "Jenjang Pendidikan",
            to: "/dashboard/master-data/education-levels",
          },
          { label: level.name },
          { label: "Tarif" },
        ]}
      />
      <PageContent>
        {query.isError ? (
          <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <span>{getErrorMessage(query.error)}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
            >
              Coba lagi
            </Button>
          </div>
        ) : null}
        <DataTable
          columns={columns}
          data={tariffs}
          loading={query.isLoading}
          features={{ search: true, sort: true, pagination: true }}
          searchPlaceholder="Cari tarif..."
          emptyMessage="Belum ada tarif."
          getRowId={getRowId}
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label="Tambah tarif"
              onClick={() => {
                setEditingTariff(null)
                setDialogOpen(true)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Tambah tarif</span>
            </Button>
          }
        />
        {dialogOpen ? (
          <TariffDialog
            key={editingTariff?.id ?? "create"}
            level={level}
            tariff={editingTariff}
            onOpenChange={setDialogOpen}
          />
        ) : null}
      </PageContent>
    </>
  )
}
