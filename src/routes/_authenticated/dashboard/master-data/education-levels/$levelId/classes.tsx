import { useCallback, useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTable } from "@/components/data-table/data-table"
import { GradeDialog } from "@/components/master-data/grade-dialog"
import { createGradeColumns } from "@/components/master-data/grade-columns"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"
import {
  educationLevelsQuery,
  gradesQuery,
  reorderGrades,
  updateGrade,
  type Grade,
} from "@/lib/master-data"
import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute(
  "/_authenticated/dashboard/master-data/education-levels/$levelId/classes"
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
  component: LevelClassesPage,
})

function LevelClassesPage() {
  const { levelId } = Route.useParams()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null)

  const levelsQuery = useQuery(educationLevelsQuery(true))
  const level = levelsQuery.data?.find((item) => item.id === levelId)

  const queryKey = useMemo(
    () => ["education-levels", levelId, "grades"],
    [levelId]
  )
  const query = useQuery(gradesQuery(levelId))
  const grades = useMemo(
    () =>
      [...(query.data ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
      ),
    [query.data]
  )

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => reorderGrades(levelId, ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Grade[]>(queryKey)
      if (previous) {
        const orderById = new Map(ids.map((id, index) => [id, index + 1]))
        queryClient.setQueryData<Grade[]>(
          queryKey,
          previous.map((grade) => ({
            ...grade,
            sortOrder: orderById.get(grade.id) ?? grade.sortOrder,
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
      void queryClient.invalidateQueries({
        queryKey: ["education-levels", levelId, "grades"],
      })
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
    },
  })

  const activeMutation = useMutation({
    mutationFn: (grade: Grade) =>
      updateGrade(grade.id, { isActive: !grade.isActive }),
    onSuccess: (_, grade) => {
      toast.success(
        grade.isActive
          ? "Kelas berhasil dinonaktifkan."
          : "Kelas berhasil diaktifkan."
      )
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ["education-levels", levelId, "grades"],
      })
      void queryClient.invalidateQueries({ queryKey: ["education-levels"] })
    },
  })

  const getRowId = useCallback((grade: Grade) => grade.id, [])

  const columns = useMemo(
    () =>
      createGradeColumns({
        onEdit: (grade) => {
          setEditingGrade(grade)
          setDialogOpen(true)
        },
        onToggleActive: (grade) => activeMutation.mutate(grade),
      }),
    [activeMutation]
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
          { label: "Kelas" },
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
          data={grades}
          loading={query.isLoading}
          features={{ search: true, sort: true, pagination: true }}
          searchPlaceholder="Cari nama kelas..."
          emptyMessage="Belum ada kelas."
          getRowId={getRowId}
          onReorder={(ids) => reorderMutation.mutate(ids)}
          toolbarActions={
            <Button
              size="icon"
              className="sm:w-auto sm:gap-1.5 sm:px-2.5"
              aria-label="Tambah kelas"
              onClick={() => {
                setEditingGrade(null)
                setDialogOpen(true)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Tambah kelas</span>
            </Button>
          }
        />
        {dialogOpen ? (
          <GradeDialog
            key={editingGrade?.id ?? "create"}
            level={level}
            grade={editingGrade}
            onOpenChange={setDialogOpen}
          />
        ) : null}
      </PageContent>
    </>
  )
}
