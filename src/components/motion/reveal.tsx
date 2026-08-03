'use client';

import type { ReactNode } from 'react';
import { useRef } from 'react';
import { gsap, motionAllowed, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';

interface RevealProps {
  children: ReactNode;
  /** Seconds to hold before starting. Use to sequence siblings. */
  delaySeconds?: number;
  /** Reveal on mount instead of waiting for the element to scroll into view. */
  immediate?: boolean;
  className?: string;
}

/**
 * Scroll-triggered entrance, once per element.
 *
 * Long console pages (activity logs, invoice history, storage breakdowns) run
 * well past the fold, and revealing panels as they arrive keeps the eye where
 * the new information is. Repeating the animation on every scroll-by would be
 * noise, so `once` is not configurable.
 */
export function Reveal({ children, delaySeconds = 0, immediate = false, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const node = ref.current;
    if (!node) return;

    if (!motionAllowed()) {
      gsap.set(node, { opacity: 1, y: 0 });
      return;
    }

    gsap.fromTo(
      node,
      { opacity: 0, y: 18 },
      {
        opacity: 1,
        y: 0,
        duration: 0.55,
        delay: delaySeconds,
        ease: 'power3.out',
        scrollTrigger: immediate
          ? undefined
          : {
              trigger: node,
              start: 'top 92%',
              once: true,
            },
      },
    );
  }, []);

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
