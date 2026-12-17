import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import { ArrowLeftIcon } from "lucide-react"
import { toast } from "sonner"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { assignmentsQuery } from "@/lib/assignments"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { newSessionSearchSchema } from "@/lib/search"
import { createSession } from "@/lib/sessions"

export const Route = createFileRoute(
  "/_authenticated/dashboard/sessions/new"
)({
  validateSearch: newSessionSearchSchema,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)

    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "TUTOR")
    ) {
      throw redirect({ to: "/dashboard" })
    }
  },
  component: NewSessionPage,
})

const PLACEHOLDER = "__placeholder__"

function NewSessionPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()

  const assignmentsQueryResult = useQuery(
    assignmentsQuery({ page: 1, limit: 100 })
  )
  const assignments = useMemo(
    () => assignmentsQueryResult.data?.data ?? [],
    [assignmentsQueryResult.data]
  )

  const [selectedAssignmentId, setSelectedAssignmentId] = useState(
    routeSearch.assignmentId ?? ""
  )
  const [sessionDate, setSessionDate] = useState("")
  const [startTime, setStartTime] = useState("15:00")
  const [subjectIds, setSubjectIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const assignmentItems = useMemo(() => {
    return {
      [PLACEHOLDER]: "Pilih penugasan tutor",
      ...Object.fromEntries(
        assignments.map((assignment) => [
          assignment.id,
          `${assignment.studentName} — ${assignment.tutorName} (${assignment.gradeName})`,
        ])
      ),
    }
  }, [assignments])

  const selectedAssignment = useMemo(
    () => assignments.find((assignment) => assignment.id === selectedAssignmentId),
    [assignments, selectedAssignmentId]
  )

  const mutation = useMutation({
    mutationFn: () =>
      createSession(selectedAssignmentId, {
        sessionDate,
        startTime,
        subjectIds,
      }),
    onSuccess: (created) => {
      toast.success("Sesi les berhasil dibuat.")
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
      void queryClient.invalidateQueries({ queryKey: ["assignments"] })
      void navigate({
        to: "/dashboard/sessions/$sessionId",
        params: { sessionId: created.id },
      })
    },
    onError: (mutationError) => {
      setServerError(getErrorMessage(mutationError))
    },
  })

  function toggleSubject(id: string, checked: boolean) {
    setSubjectIds((previous) =>
      checked
        ? [...previous, id]
        : previous.filter((subjectId) => subjectId !== id)
    )
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Sesi Les", to: "/dashboard/sessions" },
          { label: "Buat Sesi" },
        ]}
      />
      <PageContent>
        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 w-fit text-muted-foreground"
            render={<Link to="/dashboard/sessions" />}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Kembali ke daftar sesi
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">
            Buat Sesi Les
          </h1>
          <p className="text-sm text-muted-foreground">
            Jadwalkan sesi les untuk penugasan tutor yang sudah diterima.
          </p>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Detail Sesi</CardTitle>
            <CardDescription>
              Pilih penugasan, tanggal, jam mulai, dan mata pelajaran sesi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {assignmentsQueryResult.isLoading ? (
              <FieldDescription>
                Memuat daftar penugasan tutor...
              </FieldDescription>
            ) : assignmentsQueryResult.isError ? (
              <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <span>{getErrorMessage(assignmentsQueryResult.error)}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void assignmentsQueryResult.refetch()}
                >
                  Coba lagi
                </Button>
              </div>
            ) : assignments.length === 0 ? (
              <div className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
                Belum ada penugasan tutor. Penugasan dibuat setelah tutor
                menerima tawaran.
              </div>
            ) : (
              <form
                noValidate
                className="flex flex-col gap-6"
                onSubmit={(event) => {
                  event.preventDefault()
                  setError(null)
                  setServerError(null)
                  if (!selectedAssignmentId) {
                    setError("Pilih penugasan tutor terlebih dahulu.")
                    return
                  }
                  if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
                    setError("Tanggal sesi wajib diisi.")
                    return
                  }
                  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
                    setError("Jam mulai harus berformat HH:mm.")
                    return
                  }
                  if (subjectIds.length === 0) {
                    setError("Pilih minimal satu mata pelajaran.")
                    return
                  }
                  mutation.mutate()
                }}
              >
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="assignment">
                      Penugasan tutor
                    </FieldLabel>
                    <Select
                      items={assignmentItems}
                      value={selectedAssignmentId || PLACEHOLDER}
                      onValueChange={(value) => {
                        const next =
                          String(value) === PLACEHOLDER ? "" : String(value)
                        setSelectedAssignmentId(next)
                        setSubjectIds([])
                      }}
                    >
                      <SelectTrigger id="assignment" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {Object.entries(assignmentItems).map(
                            ([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            )
                          )}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {selectedAssignment ? (
                      <FieldDescription>
                        Siswa: {selectedAssignment.studentName} · Tutor:{" "}
                        {selectedAssignment.tutorName} ·{" "}
                        {selectedAssignment.levelName}
                      </FieldDescription>
                    ) : null}
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="session-date">
                        Tanggal sesi
                      </FieldLabel>
                      <Input
                        id="session-date"
                        type="date"
                        value={sessionDate}
                        onChange={(event) =>
                          setSessionDate(event.target.value)
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="start-time">Jam mulai</FieldLabel>
                      <Input
                        id="start-time"
                        type="time"
                        value={startTime}
                        onChange={(event) => setStartTime(event.target.value)}
                      />
                    </Field>
                  </div>

                  <Field>
                    <FieldLabel>Mata pelajaran</FieldLabel>
                    <FieldDescription>
                      {selectedAssignment
                        ? "Pilih satu atau lebih mapel dari pendaftaran siswa."
                        : "Pilih penugasan terlebih dahulu untuk melihat pilihan mapel."}
                    </FieldDescription>
                    {selectedAssignment && selectedAssignment.subjects.length > 0 ? (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {selectedAssignment.subjects.map((subject) => {
                          const id = `session-subject-${subject.id}`
                          return (
                            <div
                              key={subject.id}
                              className="flex items-start gap-2"
                            >
                              <Checkbox
                                id={id}
                                checked={subjectIds.includes(subject.id)}
                                onCheckedChange={(checked) =>
                                  toggleSubject(subject.id, checked === true)
                                }
                              />
                              <FieldLabel
                                htmlFor={id}
                                className="font-normal leading-tight"
                              >
                                {subject.name}
                              </FieldLabel>
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                  </Field>
                </FieldGroup>

                {error ? <FieldError>{error}</FieldError> : null}
                {serverError ? (
                  <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                    {serverError}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    render={<Link to="/dashboard/sessions" />}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={mutation.isPending}>
                    {mutation.isPending ? "Menyimpan..." : "Buat Sesi"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </PageContent>
    </>
  )
}
