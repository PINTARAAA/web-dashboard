import { useMemo, useState } from "react"
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { Link, createFileRoute, redirect } from "@tanstack/react-router"
import { ArrowLeftIcon, CheckCircle2Icon } from "lucide-react"

import { IssuePayoutDialog } from "@/components/billing/billing-dialogs"
import { PageContent, PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { MonthPicker } from "@/components/ui/month-picker"
import { Skeleton } from "@/components/ui/skeleton"
import { payoutSummaryQuery, previousPeriod } from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"
import { getErrorMessage } from "@/lib/http"
import { sessionQuery } from "@/lib/queries"

export const Route = createFileRoute("/_authenticated/dashboard/payouts/issue")(
  {
    beforeLoad: async ({ context }) => {
      const session = await context.queryClient.ensureQueryData(sessionQuery)

      if (session.user?.role !== "ADMIN") {
        throw redirect({ to: "/dashboard" })
      }
    },
    component: IssuePayoutPage,
  }
)

const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/

function IssuePayoutPage() {
  const { data: session } = useSuspenseQuery(sessionQuery)
  const [period, setPeriod] = useState(() => previousPeriod())
  const [confirmOpen, setConfirmOpen] = useState(false)

  const periodValid = PERIOD_REGEX.test(period)
  const summary = useQuery({
    ...payoutSummaryQuery(period),
    enabled: periodValid,
    placeholderData: keepPreviousData,
  })
  const data = periodValid ? summary.data : undefined

  const canIssue = useMemo(
    () =>
      Boolean(
        data &&
        data.totalSessions > 0 &&
        !summary.isLoading &&
        !summary.isFetching
      ),
    [data, summary.isLoading, summary.isFetching]
  )

  if (!session.user) {
    return null
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Honor Tutor", to: "/dashboard/payouts" },
          { label: "Terbitkan Honor" },
        ]}
      />
      <PageContent>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 w-fit text-muted-foreground"
            render={<Link to="/dashboard/payouts" />}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Kembali ke daftar
          </Button>

          <div className="flex justify-end">
            <Button
              className="shrink-0"
              disabled={!canIssue}
              onClick={() => setConfirmOpen(true)}
            >
              <CheckCircle2Icon data-icon="inline-start" />
              Terbitkan Honor
            </Button>
          </div>

          <div className="grid max-w-xs gap-4 rounded-xl border border-border/80 bg-card p-4 shadow-xs">
            <Field>
              <FieldLabel htmlFor="payout-period">Periode</FieldLabel>
              <MonthPicker
                id="payout-period"
                value={period}
                onChange={setPeriod}
                placeholder="Pilih bulan"
                clearable
              />
            </Field>
          </div>

          {!periodValid ? (
            <div className="rounded-xl border border-border/80 px-4 py-10 text-center text-sm text-muted-foreground">
              Pilih periode untuk melihat ringkasan honor.
            </div>
          ) : summary.isError ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              <span>{getErrorMessage(summary.error)}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void summary.refetch()}
              >
                Coba lagi
              </Button>
            </div>
          ) : summary.isLoading || (summary.isFetching && !data) ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Card size="sm">
                  <CardHeader>
                    <CardDescription>Tutor</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.tutorCount}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card size="sm">
                  <CardHeader>
                    <CardDescription>Sesi Siap Dibayarkan</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.totalSessions}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card size="sm">
                  <CardHeader>
                    <CardDescription>Total Honor</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {formatRupiah(data.totalAmount)}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card size="sm">
                  <CardHeader>
                    <CardDescription>Invoice Wali Lunas</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.paidInvoiceCount}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card size="sm">
                  <CardHeader>
                    <CardDescription>Invoice Wali Belum Lunas</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.unpaidInvoiceCount}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              {data.totalSessions === 0 ? (
                <div className="rounded-xl border border-border/80 px-4 py-10 text-center text-sm text-muted-foreground">
                  Belum ada sesi tertagih yang belum dibayarkan ke tutor.
                  Terbitkan invoice terlebih dahulu.
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        {confirmOpen && data && data.totalSessions > 0 ? (
          <IssuePayoutDialog
            period={period}
            tutorCount={data.tutorCount}
            sessionCount={data.totalSessions}
            totalPayout={data.totalAmount}
            onClose={() => setConfirmOpen(false)}
          />
        ) : null}
      </PageContent>
    </>
  )
}
