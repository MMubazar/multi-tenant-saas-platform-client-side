'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { staggerChild, staggerParent } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface StaggerProps {
  children: ReactNode;
  /** Seconds between children. Keep tight — this should read as one gesture. */
  gap?: number;
  delay?: number;
  className?: string;
}

/**
 * Framer-driven cascade for content whose children come and go with React state
 * (table rows, notification lists, filter results). GSAP handles the fixed
 * entrance sequences; this handles the ones that re-run on every data change.
 *
 * Variants are always passed, never conditionally dropped — the reduced-motion
 * case is handled once by `MotionConfig` in the providers. Removing the variants
 * here would strand the server-rendered hidden state and blank the content.
 */
export function Stagger({ children, gap = 0.04, delay = 0, className }: StaggerProps) {
  return (
    <motion.div initial="hidden" animate="visible" variants={staggerParent(gap, delay)} className={cn(className)}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={staggerChild} className={cn(className)}>
      {children}
    </motion.div>
  );
}
