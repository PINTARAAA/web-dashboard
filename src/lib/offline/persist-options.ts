import type { QueryClient } from "@tanstack/react-query"
import { persistQueryClientSave } from "@tanstack/react-query-persist-client"

import { queryPersister } from "./persister"
import { isQueryDehydratable, MAX_RETENTION_MS } from "./policy"

export const persistOptions = {
  persister: queryPersister,
  maxAge: MAX_RETENTION_MS,
  buster: __APP_BUILD_ID__,
  dehydrateOptions: {
    shouldDehydrateQuery: isQueryDehydratable,
  },
}

export async function saveCurrentQueryCache(queryClient: QueryClient) {
  await persistQueryClientSave({
    queryClient,
    ...persistOptions,
  })
}
