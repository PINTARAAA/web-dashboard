import { useSyncExternalStore } from "react"

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

type InstallState = {
  canInstall: boolean
  isStandalone: boolean
  isIos: boolean
}

const SERVER_SNAPSHOT: InstallState = {
  canInstall: false,
  isStandalone: false,
  isIos: false,
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
let installState: InstallState = { ...SERVER_SNAPSHOT }
const subscribers = new Set<() => void>()

function isStandaloneMode() {
  if (typeof window === "undefined") {
    return false
  }
  const navigatorWithStandalone = navigator as Navigator & {
    standalone?: boolean
  }
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  )
}

function isIosDevice() {
  if (typeof navigator === "undefined") {
    return false
  }
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

function updateState(next: Partial<InstallState>) {
  installState = { ...installState, ...next }
  for (const subscriber of subscribers) {
    subscriber()
  }
}

if (typeof window !== "undefined") {
  installState = {
    canInstall: false,
    isStandalone: isStandaloneMode(),
    isIos: isIosDevice(),
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    updateState({ canInstall: true })
  })

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null
    updateState({ canInstall: false, isStandalone: true })
  })

  const standaloneMedia = window.matchMedia("(display-mode: standalone)")
  standaloneMedia.addEventListener?.("change", () => {
    updateState({ isStandalone: isStandaloneMode() })
  })
}

function subscribe(onStoreChange: () => void) {
  subscribers.add(onStoreChange)
  return () => {
    subscribers.delete(onStoreChange)
  }
}

function getSnapshot() {
  return installState
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT
}

export function usePwaInstall() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  async function promptInstall() {
    const promptEvent = deferredPrompt
    if (!promptEvent) {
      return null
    }
    deferredPrompt = null
    updateState({ canInstall: false })
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice.outcome !== "accepted") {
      updateState({ canInstall: false })
    }
    return choice.outcome
  }

  return { ...state, promptInstall }
}
