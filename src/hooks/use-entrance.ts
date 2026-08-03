'use client';

import { useRef } from 'react';
import { gsap, motionAllowed, useGSAP } from '@/lib/gsap';

/**
 * Runs one GSAP timeline over every `[data-seq]` element inside the returned
 * scope, in DOM order.
 *
 * One timeline rather than per-element CSS animations, for two reasons: the
 * sections arrive as a single readable sweep instead of a dozen independent
 * fades, and a page can only start its sequence once its data is in — which is
 * what `ready` is for. Pass `false` while a skeleton is showing and the sequence
 * plays against the real content.
 *
 * Elements are not hidden in CSS, so a no-JS render shows everything; GSAP sets
 * the from-state inside a layout effect, before the browser's first paint.
 */
export function useEntranceSequence(ready = true) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ready || !motionAllowed()) return;

      const targets = gsap.utils.toArray<HTMLElement>('[data-seq]', scope.current);
      if (!targets.length) return;

      gsap.fromTo(
        targets,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: 'power3.out',
          stagger: 0.07,
          // Hand the nodes back with no inline transform, so hover lifts and
          // sticky positioning behave normally afterwards.
          clearProps: 'transform,opacity',
        },
      );
    },
    { scope, dependencies: [ready], revertOnUpdate: true },
  );

  return scope;
}

/**
 * Cascades table rows in from the left whenever the result set changes.
 *
 * Filtering, searching and paging all swap the rows underneath you. Without
 * movement the table looks identical whether a query returned new rows or
 * silently failed; with it, "the list just changed" is unmistakable.
 *
 * `signature` should change exactly when the rows do — page number, result
 * count and first row id are enough, and are cheaper than hashing every row.
 */
export function useRowSequence(signature: string, selector = 'tbody > tr') {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!motionAllowed()) return;

      const rows = gsap.utils.toArray<HTMLElement>(selector, scope.current);
      if (!rows.length) return;

      gsap.fromTo(
        rows,
        { opacity: 0, x: -10 },
        {
          opacity: 1,
          x: 0,
          duration: 0.32,
          ease: 'power2.out',
          stagger: 0.022,
          clearProps: 'transform,opacity',
        },
      );
    },
    { scope, dependencies: [signature, selector], revertOnUpdate: true },
  );

  return scope;
}
