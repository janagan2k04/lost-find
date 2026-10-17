import { QueryClient } from '@tanstack/react-query';

/** One query cache for the whole app (server state lives in TanStack Query). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});
