'use client';

import { useRef } from 'react';
import { gsap, motionAllowed, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';

interface CountUpProps {
  value: number;
  /** Defaults to a plain integer. Pass `formatCurrency`, `formatBytes`, … */
  format?: (value: number) => string;
  durationSeconds?: number;
  delaySeconds?: number;
  className?: string;
}

/**
 * Counts a figure up to its value with GSAP.
 *
 * Two details make this safe rather than decorative: the formatted final value
 * is what renders on the server, so the real number is present without
 * JavaScript; and the surrounding type is mono with tabular numerals, so the
 * digits never change width mid-count and nothing around it reflows.
 *
 * On a data refresh it counts from the previous value rather than from zero —
 * the movement then means "this went up by that much".
 */
export function CountUp({
  value,
  format = (input) => new Intl.NumberFormat('en-US').format(Math.round(input)),
  durationSeconds = 1.1,
  delaySeconds = 0,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);

  useGSAP(
    () => {
      const node = ref.current;
      if (!node) return;

      const from = previous.current;
      previous.current = value;

      if (!motionAllowed() || from === value) {
        node.textContent = format(value);
        return;
      }

      const counter = { current: from };

      gsap.to(counter, {
        current: value,
        duration: durationSeconds,
        delay: delaySeconds,
        ease: 'power2.out',
        onUpdate: () => {
          node.textContent = format(counter.current);
        },
        onComplete: () => {
          node.textContent = format(value);
        },
      });

      // Paint the starting figure before the browser's first frame.
      node.textContent = format(from);
    },
    { dependencies: [value], revertOnUpdate: true },
  );

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {format(value)}
    </span>
  );
}
