'use client';

import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { DURATION, EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * Every list renders this instead of a blank area. An empty table with no
 * explanation reads as a bug; an empty state with a next action does not.
 *
 * It animates in because it usually replaces something — a skeleton, or a
 * result set that a filter just emptied — and the movement signals "this is the
 * answer" rather than "the page is still loading".
 */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.base, ease: EASE }}
      className={cn('flex flex-col items-center justify-center gap-4 px-6 py-16 text-center', className)}
    >
      {Icon ? (
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed bg-muted/50">
          <Icon className="h-5 w-5 text-muted-foreground" aria-hidden />
        </div>
      ) : null}
      <div className="space-y-1.5">
        <p className="text-sm font-semibold">{title}</p>
        {description ? (
          <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </motion.div>
  );
}
