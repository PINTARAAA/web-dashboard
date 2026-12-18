import { Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { LevelChangeImpact } from "@/lib/students"

export function LevelChangeImpactDialog({
  open,
  studentName,
  impact,
  loading = false,
  error,
  pending = false,
  onCancel,
  onConfirm,
}: {
  open: boolean
  studentName: string
  impact: LevelChangeImpact | null
  loading?: boolean
  error?: string | null
  pending?: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !pending) {
          onCancel()
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah jenjang {studentName}?</DialogTitle>
          <DialogDescription>
            Perubahan jenjang berdampak pada seluruh jadwal les aktif siswa.
            Semua jadwal rutin aktif akan dihentikan otomatis mulai hari ini,
            tawaran tutor yang menunggu dibatalkan, dan tutor perlu diplot
            ulang untuk jenjang baru.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" />
            Menghitung dampak perubahan jenjang...
          </div>
        ) : error ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : impact ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <ImpactCount
                label="Jadwal rutin aktif"
                value={impact.activeScheduleCount}
              />
              <ImpactCount
                label="Tawaran tutor pending"
                value={impact.pendingOfferCount}
              />
              <ImpactCount
                label="Permohonan pending"
                value={impact.pendingRequestCount}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Sesi les yang sudah selesai tidak berubah. Sesi yang masih
              menunggu verifikasi tetap diverifikasi menggunakan jenjang lama.
            </p>
          </div>
        ) : null}

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={pending} />}
          >
            Batal
          </DialogClose>
          <Button
            disabled={loading || pending || !impact || Boolean(error)}
            onClick={onConfirm}
          >
            {pending ? "Memproses..." : "Lanjutkan perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ImpactCount({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border bg-muted/30 px-3 py-2">
      <p className="font-mono text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}
