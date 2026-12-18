import { useCallback, useMemo } from "react"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import {
  AlertTriangleIcon,
  BellIcon,
  CalendarCheckIcon,
  FileClockIcon,
  ReceiptTextIcon,
  SendIcon,
} from "lucide-react"

import { PageContent, PageHeader } from "@/components/layout/page-header"
import { DataTablePagination } from "@/components/data-table/data-table-pagination"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getErrorMessage } from "@/lib/http"
import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationsQuery,
  type NotificationItem,
  type NotificationType,
} from "@/lib/notifications"
import {
  notificationsSearchSchema,
  type NotificationsSearch,
} from "@/lib/search"
import { formatDateTime } from "@/lib/utils"

export const Route = createFileRoute(
  "/_authenticated/dashboard/notifications/"
)({
  validateSearch: notificationsSearchSchema,
  component: NotificationsPage,
})

function NotificationTypeIcon({ type }: { type: NotificationType }) {
  if (type === "TUTOR_OFFER") {
    return <SendIcon className="size-4" />
  }
  if (type === "INVOICE_DUE_SOON" || type === "INVOICE_OVERDUE") {
    return <AlertTriangleIcon className="size-4" />
  }
  if (type === "INVOICE_ISSUED") {
    return <ReceiptTextIcon className="size-4" />
  }
  if (type === "SESSION_ATTENDANCE_VERIFICATION") {
    return <CalendarCheckIcon className="size-4" />
  }
  return <FileClockIcon className="size-4" />
}

function NotificationsPage() {
  const routeSearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()

  const page = routeSearch.page ?? 1
  const limit = routeSearch.limit ?? 20
  const unreadOnly = routeSearch.filter === "unread"

  const params = useMemo(
    () => ({ page, limit, unreadOnly }),
    [page, limit, unreadOnly]
  )

  const query = useQuery({
    ...notificationsQuery(params),
    placeholderData: keepPreviousData,
  })

  const invalidateNotifications = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["notifications"] })
  }, [queryClient])

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidateNotifications,
  })

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidateNotifications,
  })

  const updateSearch = useCallback(
    (updates: Partial<NotificationsSearch>, resetPage = true) => {
      void navigate({
        search: (previous) => ({
          ...previous,
          ...updates,
          ...(resetPage ? { page: undefined } : {}),
        }),
        replace: true,
      })
    },
    [navigate]
  )

  const handleOpen = useCallback(
    (item: NotificationItem) => {
      if (!item.readAt) {
        markReadMutation.mutate(item.id)
      }
      if (item.linkPath) {
        void navigate({ href: item.linkPath })
      }
    },
    [markReadMutation, navigate]
  )

  const notifications = query.data?.data ?? []
  const unreadCount = query.data?.unreadCount ?? 0

  return (
    <>
      <PageHeader items={[{ label: "Notifikasi" }]} />
      <PageContent>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={unreadOnly ? "unread" : "all"}
            onValueChange={(value) => {
              updateSearch({
                filter: value === "unread" ? "unread" : undefined,
              })
            }}
          >
            <TabsList>
              <TabsTrigger value="all">Semua</TabsTrigger>
              <TabsTrigger value="unread">
                Belum dibaca{unreadCount > 0 ? ` (${unreadCount})` : ""}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            {markAllMutation.isPending
              ? "Menandai..."
              : "Tandai semua sudah dibaca"}
          </Button>
        </div>

        {markAllMutation.isError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {getErrorMessage(markAllMutation.error)}
          </div>
        ) : null}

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

        {query.isLoading ? (
          <Card>
            <CardContent className="flex flex-col gap-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-start gap-3">
                  <Skeleton className="size-9 rounded-md" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : notifications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <BellIcon className="size-5" />
              </div>
              <p className="font-medium">
                {unreadOnly
                  ? "Tidak ada notifikasi yang belum dibaca"
                  : "Belum ada notifikasi"}
              </p>
              <p className="text-sm text-muted-foreground">
                Notifikasi dari email dan pengingat sistem akan muncul di sini.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {notifications.map((item) => {
              const isUnread = !item.readAt
              return (
                <Item
                  key={item.id}
                  variant="outline"
                  className={
                    isUnread
                      ? "w-full cursor-pointer border-primary/30 bg-primary/5 text-left hover:bg-primary/10"
                      : "w-full cursor-pointer text-left hover:bg-muted/50"
                  }
                  render={<button type="button" />}
                  onClick={() => handleOpen(item)}
                >
                  <ItemMedia
                    variant="icon"
                    className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground"
                  >
                    <NotificationTypeIcon type={item.type} />
                  </ItemMedia>
                  <ItemContent className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <ItemTitle className="line-clamp-none">
                        {item.title}
                      </ItemTitle>
                      {isUnread ? (
                        <span
                          className="size-2 shrink-0 rounded-full bg-primary"
                          aria-label="Belum dibaca"
                        />
                      ) : null}
                    </div>
                    <ItemDescription className="line-clamp-none whitespace-pre-line">
                      {item.body}
                    </ItemDescription>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </ItemContent>
                </Item>
              )
            })}
          </div>
        )}

        {notifications.length > 0 ? (
          <DataTablePagination
            page={page}
            pageSize={limit}
            total={query.data?.total ?? 0}
            onPageChange={(nextPage) =>
              updateSearch(
                { page: nextPage <= 1 ? undefined : nextPage },
                false
              )
            }
            onPageSizeChange={(nextLimit) =>
              updateSearch({ limit: nextLimit === 20 ? undefined : nextLimit })
            }
          />
        ) : null}
      </PageContent>
    </>
  )
}
