import { useEffect, useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import {
  LayoutGridIcon,
  MapPinIcon,
  SearchIcon,
  Table2Icon,
  UserIcon,
  XIcon,
} from "lucide-react"

import { DataTable } from "@/components/data-table/data-table"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { createScheduleColumns } from "@/components/schedules/schedule-columns"
import { ScheduleEffectiveStateBadge } from "@/components/schedules/schedule-effective-state-badge"
import { AttendanceFormDialog } from "@/components/sessions/attendance-form-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getErrorMessage } from "@/lib/http"
import { isBlockedEffectiveState } from "@/lib/lesson-requests"
import { sessionQuery } from "@/lib/queries"
import { dayOfWeekLabels } from "@/lib/registrations"
import {
  resolveSlotSchedule,
  schedulesQuery,
  type ScheduleSlotItem,
} from "@/lib/schedules"
import { todayUtcDateOnly } from "@/lib/utils"

export const Route = createFileRoute("/_authenticated/dashboard/schedule/")({
  component: SchedulePage,
})

const DAYS = [1, 2, 3, 4, 5, 6, 7]

type DayFilter = "today" | "all" | `${number}`
type ViewMode = "table" | "grid"

const dayTabs: { value: DayFilter; label: string }[] = [
  { value: "today", label: "Hari Ini" },
  { value: "all", label: "Semua Hari" },
  ...DAYS.map((day) => ({
    value: `${day}` as DayFilter,
    label: dayOfWeekLabels[day],
  })),
]

function getTodayDayOfWeek() {
  const day = new Date().getDay()
  return day === 0 ? 7 : day
}

function formatTime(value: string) {
  return value.replace(":", ".")
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function SchedulePage() {
  const navigate = Route.useNavigate()
  const { data: session } = useSuspenseQuery(sessionQuery)
  const user = session.user
  const [todayDay] = useState(getTodayDayOfWeek)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [dayFilter, setDayFilter] = useState<DayFilter>("today")
  const [view, setView] = useState<ViewMode>("table")
  const [selectedSlot, setSelectedSlot] = useState<ScheduleSlotItem | null>(
    null
  )

  function canRecordAttendance(slot: ScheduleSlotItem) {
    if (!user || isBlockedEffectiveState(slot.effectiveState)) {
      return false
    }
    return (
      user.role === "ADMIN" ||
      (user.role === "TUTOR" && slot.tutor.id === user.id)
    )
  }

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === search) {
      return undefined
    }
    const timeout = window.setTimeout(() => setSearch(trimmed), 300)
    return () => window.clearTimeout(timeout)
  }, [searchInput, search])

  const selectedDay =
    dayFilter === "today"
      ? todayDay
      : dayFilter === "all"
        ? undefined
        : Number(dayFilter)

  const params = useMemo(
    () => ({
      page: 1,
      limit: 100,
      search: search || undefined,
    }),
    [search]
  )
  const query = useQuery({
    ...schedulesQuery(params),
    placeholderData: keepPreviousData,
  })
  const schedules = useMemo(() => {
    const all = query.data?.data ?? []
    if (selectedDay === undefined) {
      return all
    }
    const today = todayUtcDateOnly()
    return all.filter((item) => {
      const pattern = resolveSlotSchedule(item, today)
      const effectiveDay = pattern.blocked
        ? item.dayOfWeek
        : pattern.dayOfWeek
      return effectiveDay === selectedDay
    })
  }, [query.data, selectedDay])
  const columns = useMemo(
    () =>
      createScheduleColumns({
        canRecordAttendance,
        onRecordAttendance: (slot) => setSelectedSlot(slot),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user]
  )

  if (!user) {
    return null
  }

  const emptyMessage = search
    ? "Tidak ada jadwal les yang cocok dengan pencarian."
      : dayFilter === "today"
      ? "Tidak ada jadwal les hari ini."
      : dayFilter !== "all"
        ? `Tidak ada jadwal les pada hari ${dayOfWeekLabels[Number(dayFilter)]}.`
        : "Belum ada jadwal les rutin yang aktif."

  const loading =
    query.isLoading || (query.isFetching && query.isPlaceholderData)

  return (
    <>
      <PageHeader items={[{ label: "Jadwal Les" }]} />
      <PageContent>
        <div className="hidden md:block">
          <Tabs
            value={dayFilter}
            onValueChange={(value) => setDayFilter(value as DayFilter)}
          >
            <TabsList aria-label="Filter hari">
              {dayTabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="md:hidden">
          <Select
            items={Object.fromEntries(
              dayTabs.map((tab) => [tab.value, tab.label])
            )}
            value={dayFilter}
            onValueChange={(value) => {
              if (value !== null) {
                setDayFilter(value as DayFilter)
              }
            }}
          >
            <SelectTrigger aria-label="Filter hari" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {dayTabs.map((tab) => (
                  <SelectItem key={tab.value} value={tab.value}>
                    {tab.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <InputGroup className="w-full sm:max-w-sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={searchInput}
              placeholder="Cari nama siswa atau tutor atau mapel"
              aria-label="Cari nama siswa atau tutor atau mapel"
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {searchInput ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="Hapus pencarian"
                  onClick={() => {
                    setSearchInput("")
                    setSearch("")
                  }}
                >
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>

          <div
            role="group"
            aria-label="Mode tampilan"
            className="inline-flex items-center gap-1 rounded-md border p-0.5"
          >
            <Button
              variant={view === "table" ? "default" : "ghost"}
              size="sm"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
            >
              <Table2Icon />
              Tabel
            </Button>
            <Button
              variant={view === "grid" ? "default" : "ghost"}
              size="sm"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
            >
              <LayoutGridIcon />
              Grid
            </Button>
          </div>
        </div>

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
        ) : view === "table" ? (
          <DataTable
            columns={columns}
            data={schedules}
            loading={loading}
            features={{ sort: true, pagination: true }}
            getRowId={(item) => item.id}
            onRowClick={(item) =>
              void navigate({
                to: "/dashboard/schedule/$scheduleSlotId",
                params: { scheduleSlotId: item.id },
              })
            }
            emptyMessage={emptyMessage}
          />
        ) : loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full" />
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="rounded-md border px-4 py-10 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {schedules.map((item) => (
              <Card
                key={item.id}
                size="sm"
                className="cursor-pointer gap-3 transition-colors hover:bg-muted/40"
                onClick={() =>
                  void navigate({
                    to: "/dashboard/schedule/$scheduleSlotId",
                    params: { scheduleSlotId: item.id },
                  })
                }
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-medium">
                      {dayOfWeekLabels[item.dayOfWeek]}
                    </span>
                    <ScheduleEffectiveStateBadge state={item.effectiveState} />
                  </div>
                  <span className="text-muted-foreground tabular-nums">
                    {formatTime(item.startTime)} - {formatTime(item.endTime)}
                  </span>
                </CardHeader>
                <Separator />
                <CardContent className="gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback>
                        {getInitials(item.student.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium">{item.student.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.student.levelName} · {item.student.gradeName}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                    {(() => {
                      const pattern = resolveSlotSchedule(
                        item,
                        todayUtcDateOnly()
                      )
                      if (pattern.blocked) {
                        return (
                          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                            Absensi diblokir pada jadwal ini.
                          </span>
                        )
                      }
                      if (pattern.adjustment) {
                        return (
                          <span className="text-xs tabular-nums">
                            Efektif: {dayOfWeekLabels[pattern.dayOfWeek]}{" "}
                            {formatTime(pattern.startTime)} -{" "}
                            {formatTime(pattern.endTime)}
                          </span>
                        )
                      }
                      return null
                    })()}
                    <span className="flex items-center gap-1.5">
                      <UserIcon className="size-4 shrink-0" />
                      Tutor: {item.tutor.name}
                    </span>
                    {item.student.address ? (
                      <span className="flex items-start gap-1.5">
                        <MapPinIcon className="mt-0.5 size-4 shrink-0" />
                        {item.student.address}
                      </span>
                    ) : null}
                  </div>
                  {item.subjects.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {item.subjects.map((subject) => (
                        <span
                          key={subject.id}
                          className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
                        >
                          {subject.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {canRecordAttendance(item) ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-fit"
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelectedSlot(item)
                      }}
                    >
                      Catat Absensi
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {selectedSlot ? (
          <AttendanceFormDialog
            slot={selectedSlot}
            onClose={() => setSelectedSlot(null)}
            onCreated={(created) => {
              setSelectedSlot(null)
              void navigate({
                to: "/dashboard/sessions/$sessionId",
                params: { sessionId: created.id },
              })
            }}
          />
        ) : null}
      </PageContent>
    </>
  )
}
