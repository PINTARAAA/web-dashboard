import type { QueryFunction, QueryKey } from "@tanstack/react-query"

import { OfflineError, isOffline } from "./errors"

function waitForOnline(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (!isOffline()) {
      resolve()
      return
    }
    if (signal?.aborted) {
      reject(
        signal.reason ??
          new DOMException("The operation was aborted.", "AbortError")
      )
      return
    }

    const cleanup = () => {
      window.removeEventListener("online", onOnline)
      signal?.removeEventListener("abort", onAbort)
    }
    const onOnline = () => {
      cleanup()
      resolve()
    }
    const onAbort = () => {
      cleanup()
      reject(
        signal?.reason ??
          new DOMException("The operation was aborted.", "AbortError")
      )
    }

    window.addEventListener("online", onOnline)
    signal?.addEventListener("abort", onAbort)
  })
}

export function offlineAwareQueryFn<
  TData,
  TQueryKey extends QueryKey = QueryKey,
>(fn: QueryFunction<TData, TQueryKey>): QueryFunction<TData, TQueryKey> {
  return async (context) => {
    if (isOffline()) {
      const cached = context.client.getQueryData(context.queryKey)
      if (cached === undefined) {
        throw new OfflineError()
      }
      await waitForOnline(context.signal)
    }
    return fn(context)
  }
}
