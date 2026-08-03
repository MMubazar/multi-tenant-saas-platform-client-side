'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { PageTransition } from '@/components/motion/page-transition';
import { Button } from '@/components/ui/button';
import { DURATION, EASE } from '@/lib/motion';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

/**
 * Client-side auth gate.
 *
 * This is a UX guard, not a security boundary — every API call is independently
 * authorised server-side. Its job is to avoid rendering a shell full of failed
 * requests to someone who is not signed in.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, tenant } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  // Close the mobile drawer on navigation.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (isLoading || !isAuthenticated) return <WorkspaceLoader />;

  const inGrace = Boolean(tenant?.gracePeriodEnd && new Date(tenant.gracePeriodEnd).getTime() > Date.now());
  const isLapsed = tenant ? ['expired', 'canceled', 'unpaid'].includes(tenant.subscriptionStatus) : false;

  return (
    <div className="flex min-h-screen">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />

        {/* A billing problem is the one thing worth interrupting every page for. */}
        <AnimatePresence initial={false}>
          {inGrace || isLapsed ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: DURATION.base, ease: EASE }}
              className="overflow-hidden border-b border-warning/30 bg-warning/10"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
                  <span className="text-foreground">
                    {isLapsed
                      ? 'Your subscription has ended. Renew to restore full access.'
                      : `A payment failed. Update your card before ${formatDate(tenant?.gracePeriodEnd)} to avoid interruption.`}
                  </span>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href="/dashboard/billing">Fix billing</Link>
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* The blueprint canvas the readouts sit on. */}
        <main className="panel-grid flex-1 p-4 sm:p-6">
          <PageTransition className="mx-auto w-full max-w-7xl space-y-6">{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}

/**
 * Shown while the silent refresh settles. A determinate-looking spinner would be
 * a lie about progress we can't measure, so this is an indeterminate sweep under
 * the workspace mark.
 */
function WorkspaceLoader() {
  return (
    <div className="panel-grid flex min-h-screen flex-col items-center justify-center gap-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-primary/25 bg-primary/10">
        <span className="h-2 w-2 rounded-full bg-primary motion-safe:animate-ping" aria-hidden />
      </div>
      <div className="h-[3px] w-40 overflow-hidden rounded-full bg-muted">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-1/2 rounded-full bg-primary"
        />
      </div>
      <p className="eyebrow">Loading workspace</p>
      <span className="sr-only">Loading your workspace</span>
    </div>
  );
}
