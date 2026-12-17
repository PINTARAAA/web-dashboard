import { useCallback, useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTable } from "@/components/data-table/data-table"
import { EducationLevelDialog } from "@/components/master-data/education-level-dialog"
import { createEducationLevelColumns } from "@/components/master-data/education-level-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  educationLevelsQuery,
  reorderEducationLevels,
  type EducationLevel,
} from "@/lib/master-data"
export const Route = createFileRoute(
  "/_authenticated/dashboard/master-data/education-levels/"
)({
  component: EducationLevelsPage,
})

function EducationLevelsPage() {
  const navigate = Route.useNavigate()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingLevel, setEditingLevel] = useState<EducationLevel | null>(null)

  const queryClient = useQueryClient()
  const queryKey = useMemo(
    () => [
      "education-levels",
      { includeGrades: true, includeActiveTariff: true },
    ],
    []
  )
  const query = useQuery(educationLevelsQuery(true, true))
  const levels = useMemo(
    () => [...(query.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [query.data]
  )

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => reorderEducationLevels(ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<EducationLevel[]>(queryKey)
      if (previous) {
        const orderById = new Map(ids.map((id, index) => [id, index + 1]))
        queryClient.setQueryData<EducationLevel[]>(
          queryKey,
          previous.map((level) => ({
            ...level,
            sortOrder: orderById.get(level.id) ?? level.sortOrder,
          }))
        )
      }
      return { previous }
    },
    onError: (error, _ids, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous)
      }
      toast.error(getErrorMessage(error))
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
    },
  })

  const getRowId = useCallback((level: EducationLevel) => level.id, [])

  const columns = useMemo(
    () =>
      createEducationLevelColumns({
        onEdit: (level) => {
          setEditingLevel(level)
          setDialogOpen(true)
        },
        onManageGrades: (level) =>
          void navigate({
            to: "/dashboard/master-data/education-levels/$levelId/classes",
            params: { levelId: level.id },
          }),
        onManageTariffs: (level) =>
          void navigate({
            to: "/dashboard/master-data/education-levels/$levelId/tariffs",
            params: { levelId: level.id },
          }),
      }),
    [navigate]
  )

  return (
    <>
      <PageHeader items={[{ label: "Jenjang Pendidikan" }]} />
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
          data={levels}
          loading={query.isLoading}
          features={{ search: true, sort: true, pagination: true }}
          searchPlaceholder="Cari kode atau nama jenjang..."
          emptyMessage="Belum ada jenjang pendidikan."
          getRowId={getRowId}
          onReorder={(ids) => reorderMutation.mutate(ids)}
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label="Tambah jenjang"
              onClick={() => {
                setEditingLevel(null)
                setDialogOpen(true)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Tambah jenjang</span>
            </Button>
          }
        />
        {dialogOpen ? (
          <EducationLevelDialog
            key={editingLevel?.id ?? "create"}
            open
            onOpenChange={setDialogOpen}
            level={editingLevel}
          />
        ) : null}
      </PageContent>
    </>
  )
}
