export const OFFLINE_DATA_MESSAGE =
  "Anda sedang offline dan data ini belum tersimpan di perangkat."

export const OFFLINE_ACTION_MESSAGE =
  "Anda sedang offline. Aksi ini membutuhkan koneksi internet."

export class OfflineError extends Error {
  constructor(message = OFFLINE_DATA_MESSAGE) {
    super(message)
    this.name = "OfflineError"
  }
}

export function isOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false
}
