import { useMemo, useState } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { CalendarClockIcon } from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels } from "@/lib/registrations"
import { schedulesQuery } from "@/lib/schedules"

export const Route = createFileRoute("/_authenticated/dashboard/jadwal/")({
  component: SchedulePage,
})

const DAYS = [1, 2, 3, 4, 5, 6, 7]

function SchedulePage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [search, setSearch] = useState("")
  const [selectedDay, setSelectedDay] = useState<number | undefined>(undefined)

  const params = useMemo(
    () => ({
      page: 1,
      limit: 100,
      search: search.trim() || undefined,
      dayOfWeek: selectedDay,
    }),
    [search, selectedDay]
  )
  const query = useQuery(schedulesQuery(params))
  const schedules = useMemo(() => query.data?.data ?? [], [query.data])

  const grouped = useMemo(() => {
    const map = new Map<number, typeof schedules>()
    for (const day of DAYS) map.set(day, [])
    for (const item of schedules) {
      const list = map.get(item.dayOfWeek) ?? []
      list.push(item)
      map.set(item.dayOfWeek, list)
    }
    return map
  }, [schedules])

  if (!user) {
    return null
  }

  const subtitle =
    user.role === "ADMIN"
      ? "Lihat seluruh jadwal les rutin mingguan yang sudah diplot ke tutor."
      : user.role === "TUTOR"
        ? "Lihat jadwal les rutin mingguan Anda."
        : "Lihat jadwal les rutin mingguan anak Anda beserta tutornya."

  return (
    <>
      <PageHeader items={[{ label: "Jadwal Les" }]} />
      <PageContent>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Jadwal Les</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-md border p-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="schedule-search" className="text-xs text-muted-foreground">
              Cari
            </label>
            <Input
              id="schedule-search"
              placeholder="Nama siswa atau tutor"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-56"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant={selectedDay === undefined ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedDay(undefined)}
            >
              Semua hari
            </Button>
            {DAYS.map((day) => (
              <Button
                key={day}
                variant={selectedDay === day ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedDay(day)}
              >
                {dayOfWeekLabels[day]}
              </Button>
            ))}
          </div>
        </div>

        {query.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full" />
            ))}
          </div>
        ) : query.isError ? (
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
        ) : schedules.length === 0 ? (
          <div className="rounded-md border px-4 py-10 text-center text-sm text-muted-foreground">
            Belum ada jadwal les rutin yang aktif.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {DAYS.filter((day) => !selectedDay || day === selectedDay).map(
              (day) => {
                const items = grouped.get(day) ?? []
                if (items.length === 0) return null
                return (
                  <Card key={day}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CalendarClockIcon className="size-4" />
                        {dayOfWeekLabels[day]}
                      </CardTitle>
                      <CardDescription>{items.length} slot jadwal</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                      {items.map((item) => (
                        <div key={item.id} className="rounded-md border p-3 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                            <span>{item.student.name}</span>
                            <span className="tabular-nums">
                              {item.startTime} – {item.endTime}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.student.gradeName} · Tutor: {item.tutor.name}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.subjects.map((subject) => (
                              <span
                                key={subject.id}
                                className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                              >
                                {subject.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )
              }
            )}
          </div>
        )}
      </PageContent>
    </>
  )
}
