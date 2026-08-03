'use client';

import { useRef } from 'react';
import { gsap, motionAllowed, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';

type Tone = 'primary' | 'success' | 'warning' | 'destructive';

interface GaugeRailProps {
  /** 0–100. Values outside the range are clamped. */
  value: number;
  segments?: number;
  size?: 'sm' | 'md';
  tone?: Tone;
  label: string;
  className?: string;
}

const TONE_FILL: Record<Tone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
};

/**
 * A discrete level meter rather than a continuous bar.
 *
 * Segments are the point: a plan limit is something you read as "how many
 * notches left", and ticks answer that at a glance in a way a smooth bar
 * doesn't. Filling left-to-right on mount is the console's one repeated gesture.
 */
export function GaugeRail({ value, segments = 28, size = 'md', tone, label, className }: GaugeRailProps) {
  const ref = useRef<HTMLDivElement>(null);
  const clamped = Math.max(0, Math.min(100, value));
  const filled = Math.max(clamped > 0 ? 1 : 0, Math.round((clamped / 100) * segments));

  // Escalate the colour only once a limit is genuinely at risk, not before.
  const resolvedTone: Tone = tone ?? (clamped >= 90 ? 'destructive' : clamped >= 75 ? 'warning' : 'primary');

  useGSAP(
    () => {
      if (!motionAllowed()) return;

      const lit = ref.current?.querySelectorAll('[data-lit="true"]');
      if (!lit?.length) return;

      gsap.from(lit, {
        scaleY: 0.35,
        opacity: 0.15,
        duration: 0.34,
        ease: 'power2.out',
        stagger: 0.016,
      });
    },
    { dependencies: [filled, resolvedTone], revertOnUpdate: true },
  );

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn('flex items-end gap-[2px]', className)}
    >
      {Array.from({ length: segments }).map((_, index) => {
        const isLit = index < filled;
        return (
          <span
            key={index}
            data-lit={isLit}
            className={cn(
              'flex-1 origin-bottom rounded-[1px] transition-colors duration-300',
              size === 'sm' ? 'h-1.5' : 'h-2.5',
              isLit ? TONE_FILL[resolvedTone] : 'bg-[hsl(var(--rail-empty))]',
            )}
          />
        );
      })}
    </div>
  );
}
