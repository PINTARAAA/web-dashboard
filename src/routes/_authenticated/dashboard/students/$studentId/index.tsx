import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  ClipboardPlusIcon,
  PencilIcon,
} from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { UserAvatar } from "@/components/user-avatar"
import { RegistrationStatusBadge } from "@/components/registrations/registration-status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { studentGenderLabels } from "@/lib/registrations"
import { studentQuery } from "@/lib/students"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/students/$studentId/"
)({
  beforeLoad: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery)
    if (
      !session.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "PARENT")
    ) {
      throw redirect({ to: "/dashboard" })
    }
    try {
      await context.queryClient.ensureQueryData(studentQuery(params.studentId))
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        throw redirect({ to: "/dashboard/students" })
      }
      throw error
    }
  },
  component: StudentDetailPage,
})

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
})

function formatDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function DetailField({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  )
}

function StudentDetailPage() {
  const { studentId } = Route.useParams()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const { data: student } = useSuspenseQuery(studentQuery(studentId))
  const user = session.user
  if (!user) return null

  const isAdmin = user.role === "ADMIN"

  return (
    <>
      <PageHeader
        items={[
          {
            label: isAdmin ? "Data Siswa" : "Anak Saya",
            to: "/dashboard/students",
          },
          { label: student.name },
        ]}
      />
      <PageContent>
        <div className="mx-auto w-full max-w-6xl">
          <div className="border-b border-border/80 pb-7">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2.5 mb-3 w-fit text-muted-foreground"
              render={<Link to="/dashboard/students" />}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Kembali ke daftar
            </Button>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <UserAvatar
                  name={student.name}
                  avatarUrl={student.avatarUrl}
                  size="lg"
                  className="size-16 shrink-0"
                />
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight">
                    {student.name}
                  </h1>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {student.levelName} ({student.levelCode}) · {student.gradeName}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  render={
                    <Link
                      to="/dashboard/students/$studentId/edit"
                      params={{ studentId: student.id }}
                    />
                  }
                >
                  <PencilIcon data-icon="inline-start" />
                  Edit profil
                </Button>
                <Button
                  render={
                    <Link
                      to="/dashboard/registrations/new"
                      search={{ studentId: student.id, mode: "EXISTING" }}
                    />
                  }
                >
                  <ClipboardPlusIcon data-icon="inline-start" />
                  Daftarkan Les
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12">
            <main className="min-w-0 space-y-8 lg:col-span-8">
              <section>
                <h2 className="mb-4 text-sm font-semibold">
                  Data Siswa & Akademik
                </h2>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                  <DetailField label="Nama siswa">{student.name}</DetailField>
                  <DetailField label="Jenis kelamin">
                    {studentGenderLabels[student.gender]}
                  </DetailField>
                  <DetailField label="Tanggal lahir">
                    {formatDateOnly(student.birthDate)}
                  </DetailField>
                  <DetailField label="Nama sekolah">
                    {student.schoolName}
                  </DetailField>
                  <DetailField label="Jenjang">
                    {student.levelName} ({student.levelCode})
                  </DetailField>
                  <DetailField label="Kelas">{student.gradeName}</DetailField>
                  <DetailField
                    label="Catatan identitas"
                    className="sm:col-span-2"
                  >
                    {student.identityNotes ?? "—"}
                  </DetailField>
                  <DetailField
                    label="Alamat lengkap"
                    className="sm:col-span-2"
                  >
                    {student.address}
                  </DetailField>
                </dl>
              </section>

              <section className="border-t border-border/70 pt-8">
                <h2 className="mb-4 text-sm font-semibold">
                  Riwayat Pendaftaran
                </h2>
                {student.registrations.length === 0 ? (
                  <p className="rounded-md border py-4 text-center text-sm text-muted-foreground">
                    Belum ada pendaftaran untuk siswa ini.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-4">Pendaftaran</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Sesi/Minggu</TableHead>
                          <TableHead className="pr-4 text-right">
                            Aksi
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {student.registrations.map((registration) => (
                          <TableRow key={registration.id}>
                            <TableCell className="py-3 pl-4">
                              <span className="font-medium">
                                {formatDateTime(registration.submittedAt)}
                              </span>
                            </TableCell>
                            <TableCell className="py-3">
                              <RegistrationStatusBadge
                                status={registration.workflowStatus}
                              />
                            </TableCell>
                            <TableCell className="py-3">
                              {registration.sessionsPerWeek} sesi
                            </TableCell>
                            <TableCell className="py-3 pr-4 text-right">
                              <Button
                                variant="link"
                                size="sm"
                                render={
                                  <Link
                                    to="/dashboard/registrations/$registrationId"
                                    params={{
                                      registrationId: registration.id,
                                    }}
                                  />
                                }
                              >
                                Detail
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </section>
            </main>

            <aside className="min-w-0 lg:col-span-4">
              <div className="rounded-lg border p-4">
                <h2 className="mb-3 text-sm font-semibold">Data Wali Murid</h2>
                <dl className="space-y-3">
                  <DetailField label="Nama wali">
                    {student.parent.name}
                  </DetailField>
                  <DetailField label="Email">
                    {student.parent.email ?? "—"}
                  </DetailField>
                  <DetailField label="Nomor telepon">
                    {student.parent.phone ?? "—"}
                  </DetailField>
                </dl>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">
                    {student.registrations.length} pendaftaran
                  </Badge>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </PageContent>
    </>
  )
}
