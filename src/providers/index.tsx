'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider } from './auth-provider';
import { QueryProvider } from './query-provider';
import { ThemeProvider } from './theme-provider';

/**
 * Provider order matters: QueryProvider must wrap AuthProvider because the auth
 * context clears the query cache on logout.
 *
 * `reducedMotion="user"` is the load-bearing accessibility setting for every
 * Framer animation in the app: it drops transform and layout animation when the
 * OS asks for reduced motion, while still resolving elements to their final
 * state. Branching on `useReducedMotion()` to skip variants instead would leave
 * the server-rendered `opacity: 0` in place and hide the content outright.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <QueryProvider>
          <AuthProvider>
            {children}
            <Toaster position="top-right" richColors closeButton duration={5000} />
          </AuthProvider>
        </QueryProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
