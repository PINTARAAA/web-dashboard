import { useEffect, useId, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError } from "@/components/ui/field"
import { getErrorMessage } from "@/lib/http"

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"]

function getAvatarFileError(file: File) {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return "Format foto harus JPEG, PNG, atau WebP."
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return "Ukuran foto maksimal 5 MB."
  }
  return null
}

export function AvatarPicker({
  name,
  avatarUrl,
  inputId,
  file,
  onFileChange,
  removeExisting = false,
  onRemoveExistingChange,
  description,
  disabled = false,
  error,
}: {
  name: string
  avatarUrl?: string | null
  inputId?: string
  file: File | null
  onFileChange: (file: File | null) => void
  removeExisting?: boolean
  onRemoveExistingChange?: (removed: boolean) => void
  description?: string
  disabled?: boolean
  error?: string | null
}) {
  const generatedId = useId()
  const resolvedInputId = inputId ?? generatedId
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file]
  )

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  useEffect(() => {
    if (!file && fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [file])

  function resetInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0] ?? null
    setLocalError(null)
    if (!nextFile) {
      onFileChange(null)
      return
    }
    const fileError = getAvatarFileError(nextFile)
    if (fileError) {
      resetInput()
      onFileChange(null)
      setLocalError(fileError)
      return
    }
    onFileChange(nextFile)
    if (removeExisting) {
      onRemoveExistingChange?.(false)
    }
  }

  function handleRemove() {
    setLocalError(null)
    resetInput()
    onFileChange(null)
    onRemoveExistingChange?.(true)
  }

  function handleCancel() {
    setLocalError(null)
    resetInput()
    onFileChange(null)
    onRemoveExistingChange?.(false)
  }

  const displayAvatarUrl = removeExisting ? null : avatarUrl
  const shownError = localError ?? error

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <UserAvatar
          name={name}
          avatarUrl={displayAvatarUrl}
          previewUrl={previewUrl}
          size="lg"
          className="size-20"
        />
        <div className="flex flex-1 flex-col gap-2">
          <input
            ref={fileInputRef}
            id={resolvedInputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={disabled}
            onChange={handleFileChange}
          />
          <FieldDescription>
            {description ??
              "Format JPEG, PNG, atau WebP dengan ukuran maksimal 5 MB."}
          </FieldDescription>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              {file ? "Ganti pilihan" : "Pilih foto"}
            </Button>
            {file || removeExisting ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={handleCancel}
              >
                Batalkan
              </Button>
            ) : null}
            {avatarUrl && !file && !removeExisting ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={handleRemove}
              >
                Hapus foto
              </Button>
            ) : null}
          </div>
          {file ? (
            <p className="truncate text-xs text-muted-foreground">
              Dipilih: {file.name}
            </p>
          ) : removeExisting ? (
            <p className="text-xs text-muted-foreground">
              Foto akan dihapus saat Anda menyimpan perubahan.
            </p>
          ) : null}
          {shownError ? <FieldError>{shownError}</FieldError> : null}
        </div>
      </div>
    </div>
  )
}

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
              const fileError = getAvatarFileError(file)
              if (fileError) {
                clearSelectedFile()
                setError(fileError)
                return
              }
              setSelectedFile(file)
            }}
          />
          <FieldDescription>
            {description ??
              "Format JPEG, PNG, atau WebP dengan ukuran maksimal 5 MB."}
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
