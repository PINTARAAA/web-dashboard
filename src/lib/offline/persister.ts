import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister"
import type {
  Persister,
  PersistedClient,
} from "@tanstack/react-query-persist-client"
import { del, get, set } from "idb-keyval"

import {
  isQueryPersistable,
  MAX_PERSISTED_QUERIES,
  pruneQueries,
} from "./policy"

const CACHE_KEY = "jelajah-ilmu-query-cache"

const storage = {
  getItem: async (key: string) => (await get<string>(key)) ?? null,
  setItem: async (key: string, value: string) => {
    await set(key, value)
  },
  removeItem: async (key: string) => {
    await del(key)
  },
}

const basePersister = createAsyncStoragePersister({
  storage,
  key: CACHE_KEY,
  throttleTime: 750,
})

export const queryPersister: Persister = {
  persistClient(client: PersistedClient) {
    const queries = pruneQueries(client.clientState.queries)
    return basePersister.persistClient({
      ...client,
      clientState: {
        ...client.clientState,
        queries,
      },
    })
  },
  async restoreClient() {
    const client = await basePersister.restoreClient()
    if (!client) {
      return undefined
    }
    const now = Date.now()
    const queries = client.clientState.queries
      .filter((query) => isQueryPersistable(query, now))
      .slice(0, MAX_PERSISTED_QUERIES)
    if (queries.length === 0) {
      return undefined
    }
    return {
      ...client,
      clientState: {
        ...client.clientState,
        queries,
      },
    }
  },
  removeClient: () => basePersister.removeClient(),
}

export async function clearPersistedQueryCache() {
  await queryPersister.removeClient()
}
