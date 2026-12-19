import { IdentityCell } from "@/components/identity-cell"
import { ChevronDownIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatShortDate, type PayoutPreviewResponse } from "@/lib/billing"
import { formatRupiah } from "@/lib/currency"

export function PayoutPreview({ preview }: { preview: PayoutPreviewResponse }) {
  return (
    <div className="flex flex-col gap-3">
      {preview.tutors.map((tutor, index) => (
        <div
          key={tutor.tutorId}
          className="rounded-xl bg-card text-sm text-card-foreground shadow-xs ring-1 ring-foreground/10"
        >
          <Collapsible defaultOpen={index === 0 || preview.tutors.length <= 3}>
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/40 [&[aria-expanded=true]_svg]:rotate-180">
              <div className="flex min-w-0 items-center gap-2">
                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform" />
                <IdentityCell
                  name={tutor.tutorName}
                  avatarUrl={tutor.tutorAvatarUrl}
                  nameClassName="font-medium"
                />
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground tabular-nums">
                <span>{tutor.sessionCount} sesi</span>
                <span className="font-medium text-foreground">
                  {formatRupiah(tutor.totalAmount)}
                </span>
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="border-t border-border/80 p-4">
                <div className="overflow-hidden rounded-lg border border-border/80">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="pl-3">Tanggal</TableHead>
                        <TableHead>Siswa</TableHead>
                        <TableHead className="pr-3 text-right">
                          Nominal
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tutor.sessions.map((session) => (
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
                          <TableCell>
                            <IdentityCell
                              name={session.studentName}
                              avatarUrl={session.studentAvatarUrl}
                              nameClassName="text-muted-foreground"
                            />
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
            </CollapsibleContent>
          </Collapsible>
        </div>
      ))}
    </div>
  )
}
