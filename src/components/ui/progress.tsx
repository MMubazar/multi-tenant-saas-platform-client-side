'use client';

import * as React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { gsap, motionAllowed, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';

/**
 * The fill is animated by GSAP rather than a CSS transition. A CSS transition
 * only runs when the value changes after mount, so a bar arriving with data
 * would snap to its final width; GSAP sweeps it out from empty on first paint
 * and re-tweens from wherever it was on every update.
 */
const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & { indicatorClassName?: string }
>(({ className, value, indicatorClassName, ...props }, ref) => {
  const indicatorRef = React.useRef<HTMLDivElement>(null);
  const target = Math.max(0, Math.min(100, value ?? 0)) / 100;

  useGSAP(
    () => {
      const node = indicatorRef.current;
      if (!node) return;

      if (!motionAllowed()) {
        gsap.set(node, { scaleX: target });
        return;
      }

      gsap.to(node, { scaleX: target, duration: 0.75, ease: 'power3.out' });
    },
    { dependencies: [target] },
  );

  return (
    <ProgressPrimitive.Root
      ref={ref}
      value={value}
      className={cn('relative h-2 w-full overflow-hidden rounded-full bg-muted', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        ref={indicatorRef}
        className={cn('h-full w-full origin-left bg-primary', indicatorClassName)}
        style={{ transform: 'scaleX(0)' }}
      />
    </ProgressPrimitive.Root>
  );
});
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
