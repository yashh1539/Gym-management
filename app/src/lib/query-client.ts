import { QueryClient } from '@tanstack/react-query';
import { get, set, del } from 'idb-keyval';
import type { PersistedClient } from '@tanstack/react-query-persist-client';

/**
 * TanStack Query client with IndexedDB persistence for read caches.
 * Writes (mutations) are never cached/persisted.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      gcTime: 1000 * 60 * 60, // 1 hour
      retry: 2,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
});

const IDB_KEY = 'gym-query-cache';

/**
 * IndexedDB persister for TanStack Query.
 * Only persists query data (member lists) for offline access.
 */
export const idbPersister = {
  persistClient: async (client: PersistedClient) => {
    await set(IDB_KEY, client);
  },
  restoreClient: async (): Promise<PersistedClient | undefined> => {
    return await get<PersistedClient>(IDB_KEY);
  },
  removeClient: async () => {
    await del(IDB_KEY);
  },
};
