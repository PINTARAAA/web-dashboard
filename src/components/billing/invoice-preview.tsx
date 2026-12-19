import { IdentityCell } from "@/components/identity-cell"
import { ChevronDownIcon } from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatShortDate, type BillingPreviewResponse } from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"

export function InvoicePreview({
  preview,
}: {
  preview: BillingPreviewResponse
}) {
  return (
    <div className="flex flex-col gap-3">
      {preview.parents.map((parent, index) => (
        <div
          key={parent.parentId}
          className="rounded-xl bg-card text-sm text-card-foreground shadow-xs ring-1 ring-foreground/10"
        >
          <Collapsible defaultOpen={index === 0 || preview.parents.length <= 3}>
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/40 [&[aria-expanded=true]_svg]:rotate-180">
              <div className="flex min-w-0 items-center gap-2">
                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform" />
                <IdentityCell
                  name={parent.parentName}
                  avatarUrl={parent.parentAvatarUrl}
                  nameClassName="font-medium"
                />
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground tabular-nums">
                <span>{parent.sessionCount} sesi</span>
                <span className="font-medium text-foreground">
                  {formatRupiah(parent.totalAmount)}
                </span>
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="flex flex-col gap-5 border-t border-border/80 px-4 py-4">
                {parent.students.map((student) => (
                  <div key={student.studentId} className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <IdentityCell
                        name={student.studentName}
                        avatarUrl={student.studentAvatarUrl}
                        nameClassName="text-sm font-medium"
                      />
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {student.sessionCount} sesi ·{" "}
                        {formatRupiah(student.totalAmount)}
                      </p>
                    </div>
                    <div className="overflow-hidden rounded-lg border border-border/80">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-3">Tanggal</TableHead>
                            <TableHead>Mata Pelajaran</TableHead>
                            <TableHead>Durasi</TableHead>
                            <TableHead className="pr-3 text-right">
                              Nominal
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {student.sessions.map((session) => (
                            <TableRow key={session.sessionId}>
                              <TableCell className="pl-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-medium">
                                    {formatShortDate(session.sessionDate)}
                                  </span>
                                  {session.isOutsidePeriod ? (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px]"
                                    >
                                      Sesi susulan
                                    </Badge>
                                  ) : null}
                                </div>
                              </TableCell>
                              <TableCell className="whitespace-normal text-muted-foreground">
                                {session.subjectNames.length > 0
                                  ? session.subjectNames.join(", ")
                                  : "-"}
                              </TableCell>
                              <TableCell className="text-muted-foreground tabular-nums">
                                {session.durationMinutes} menit
                              </TableCell>
                              <TableCell className="pr-3 text-right font-medium tabular-nums">
                                {formatRupiah(session.amount)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      ))}
    </div>
  )
}
