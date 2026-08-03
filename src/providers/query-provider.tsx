'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, type QueryCache } from '@tanstack/react-query';
import { QueryCache as Cache, MutationCache } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { toast } from 'sonner';
import { ApiClientError } from '@/lib/api-client';

/**
 * One place decides how server errors surface.
 *
 * Mutations toast by default (the user just acted, they expect feedback).
 * Queries stay silent unless they fail with something the user can act on —
 * a background refetch failing should not spam the screen.
 *
 * 401s are excluded everywhere: the axios interceptor already handles session
 * expiry, and a duplicate toast would be noise on top of a redirect.
 */
function isSilent(error: unknown): boolean {
  return error instanceof ApiClientError && (error.isAuth || error.isValidation);
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new Cache({
          onError: (error, query) => {
            if (isSilent(error)) return;
            // Only complain about the first load; a failed refetch keeps stale data on screen.
            if (query.state.data !== undefined) return;
            toast.error(error instanceof Error ? error.message : 'Failed to load data.');
          },
        }) as QueryCache,
        mutationCache: new MutationCache({
          onError: (error) => {
            if (isSilent(error)) return;
            toast.error(error instanceof Error ? error.message : 'Something went wrong.');
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              // Never retry a request the server rejected on purpose.
              if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) return false;
              return failureCount < 2;
            },
          },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      {children}
      {process.env.NODE_ENV === 'development' ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  );
}
