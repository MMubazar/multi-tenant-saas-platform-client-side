'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/providers/auth-provider';

/**
 * Entry point. Waits for the silent-refresh attempt to settle before deciding
 * where to send the visitor — routing on an unresolved auth state would bounce
 * signed-in users to the login screen on every cold load.
 */
export default function RootPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    router.replace(isAuthenticated ? '/dashboard' : '/login');
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="panel-grid flex min-h-screen flex-col items-center justify-center gap-5">
      <div className="h-[3px] w-32 overflow-hidden rounded-full bg-muted">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-1/2 rounded-full bg-primary"
        />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
