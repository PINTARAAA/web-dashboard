import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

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
import type { PublicUser } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { updateUserStatus } from "@/lib/users"

export function UserStatusDialog({
  user,
  onClose,
}: {
  user: PublicUser | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (target: PublicUser) =>
      updateUserStatus(
        target.id,
        target.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"
      ),
    onSuccess: (updated) => {
      toast.success(
        updated.status === "ACTIVE"
          ? "Pengguna berhasil diaktifkan."
          : "Pengguna berhasil ditangguhkan."
      )
      void queryClient.invalidateQueries({ queryKey: ["users"] })
      onClose()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  if (!user) {
    return null
  }

  const isSuspending = user.status === "ACTIVE"

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isSuspending ? "Tangguhkan pengguna?" : "Aktifkan pengguna?"}
          </DialogTitle>
          <DialogDescription>
            {isSuspending
              ? `${user.name} tidak akan bisa masuk dan semua sesi aktifnya akan dicabut.`
              : `${user.name} akan dapat kembali masuk ke akun.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={mutation.isPending} />}
          >
            Batal
          </DialogClose>
          <Button
            variant={isSuspending ? "destructive" : "default"}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(user)}
          >
            {mutation.isPending
              ? "Memproses..."
              : isSuspending
                ? "Tangguhkan"
                : "Aktifkan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
