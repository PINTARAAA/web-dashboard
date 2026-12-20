import { useEffect } from "react"
import { toast } from "sonner"
import { useRegisterSW } from "virtual:pwa-register/react"

export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (!needRefresh) {
      return undefined
    }
    const toastId = toast("Versi baru tersedia", {
      description: "Muat ulang untuk menggunakan versi terbaru aplikasi.",
      duration: Infinity,
      action: {
        label: "Muat ulang",
        onClick: () => {
          void updateServiceWorker(true)
        },
      },
      onDismiss: () => setNeedRefresh(false),
      onAutoClose: () => setNeedRefresh(false),
    })
    return () => {
      toast.dismiss(toastId)
    }
  }, [needRefresh, setNeedRefresh, updateServiceWorker])

  return null
}
