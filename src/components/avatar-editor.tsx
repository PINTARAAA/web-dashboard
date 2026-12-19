import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError } from "@/components/ui/field"
import { getErrorMessage } from "@/lib/http"

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"]

export function ProfileAvatarEditor({
  name,
  avatarUrl,
  inputId,
  onUpload,
  onDelete,
  onUpdated,
  description,
}: {
  name: string
  avatarUrl?: string | null
  inputId?: string
  onUpload: (file: File) => Promise<{ avatarUrl?: string | null } | void>
  onDelete: () => Promise<{ avatarUrl?: string | null } | void>
  onUpdated?: () => void
  description?: string
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : null),
    [selectedFile]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  function clearSelectedFile() {
    setSelectedFile(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  async function handleSave() {
    if (!selectedFile || isPending) return
    setIsPending(true)
    setError(null)
    try {
      await onUpload(selectedFile)
      clearSelectedFile()
      onUpdated?.()
      toast.success("Foto profil berhasil diperbarui.")
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setIsPending(false)
    }
  }

  async function handleDelete() {
    if (isPending) return
    setIsPending(true)
    setError(null)
    try {
      await onDelete()
      clearSelectedFile()
      onUpdated?.()
      toast.success("Foto profil berhasil dihapus.")
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <UserAvatar
          name={name}
          avatarUrl={avatarUrl}
          previewUrl={previewUrl}
          size="lg"
          className="size-20"
        />
        <div className="flex flex-1 flex-col gap-2">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={isPending}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null
              setError(null)
              if (!file) {
                setSelectedFile(null)
                return
              }
              if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
                clearSelectedFile()
                setError("Format foto harus JPEG, PNG, atau WebP.")
                return
              }
              if (file.size > MAX_AVATAR_BYTES) {
                clearSelectedFile()
                setError("Ukuran foto maksimal 5 MB.")
                return
              }
              setSelectedFile(file)
            }}
          />
          <FieldDescription>
            {description ?? "Format JPEG, PNG, atau WebP dengan ukuran maksimal 5 MB."}
          </FieldDescription>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              {selectedFile ? "Ganti pilihan" : "Pilih foto"}
            </Button>
            {selectedFile ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={isPending}
                  onClick={() => void handleSave()}
                >
                  {isPending ? "Menyimpan..." : "Simpan foto"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={clearSelectedFile}
                >
                  Batalkan
                </Button>
              </>
            ) : null}
            {avatarUrl && !selectedFile ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isPending}
                onClick={() => void handleDelete()}
              >
                {isPending ? "Menghapus..." : "Hapus foto"}
              </Button>
            ) : null}
          </div>
          {selectedFile ? (
            <p className="truncate text-xs text-muted-foreground">
              Dipilih: {selectedFile.name}
            </p>
          ) : null}
          {error ? <FieldError>{error}</FieldError> : null}
        </div>
      </div>
    </div>
  )
}
