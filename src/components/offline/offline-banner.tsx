import { WifiOffIcon } from "lucide-react"

import { useOnlineStatus } from "@/hooks/use-online-status"

export function OfflineBanner() {
  const online = useOnlineStatus()

  if (online) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-600 px-3 py-1.5 text-center text-xs font-medium text-white shadow-sm sm:text-sm dark:bg-amber-700"
    >
      <WifiOffIcon className="size-4 shrink-0" aria-hidden="true" />
      <span>
        Mode offline — menampilkan data tersimpan. Perubahan tidak dapat
        dilakukan sampai koneksi kembali.
      </span>
    </div>
  )
}
