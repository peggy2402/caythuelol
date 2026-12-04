import { QueryClient } from '@tanstack/react-query';

import { registerSessionResetListener } from '@/core/auth/session-reset';
import { AppError } from '@/core/errors';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: (failureCount, error) => {
          if (
            error instanceof AppError &&
            (error.isAuthError || error.status === 403 || error.status === 404)
          ) {
            return false;
          }
          return failureCount < 1;
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryClient = createAppQueryClient();

// Ensure cached server data is wiped automatically whenever session resets (logout or 401).
registerSessionResetListener(() => {
  queryClient.clear();
});
