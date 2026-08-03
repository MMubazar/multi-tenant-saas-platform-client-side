'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { DURATION, EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

/**
 * Route transition for the workspace shell.
 *
 * Keyed on the pathname so each route mounts its own element and plays an
 * entrance. This is enter-only on purpose: the App Router swaps `children`
 * synchronously on navigation, so an exit animation would need the outgoing
 * tree held in memory — a lot of machinery for 150ms nobody waits around for.
 *
 * The wrapper animates only itself. Page content runs its own GSAP sequences on
 * its own nodes, so nothing fights over the same transform. Reduced motion is
 * handled by `MotionConfig` rather than by rendering a different element here —
 * swapping the tree at hydration time would mismatch the server's markup.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = usePathname();

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.base, ease: EASE }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
