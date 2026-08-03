'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { GSAP_EASE } from '@/lib/motion';

/**
 * Single registration point. Registering plugins from several modules is
 * harmless but makes tree-shaking unpredictable, so every GSAP consumer imports
 * from here instead of from `gsap` directly.
 *
 * `useGSAP` is registered as a plugin so GSAP's context cleanup runs on
 * unmount — without it, React Strict Mode's double-invoke leaves duplicate
 * tweens attached to the same nodes.
 */
gsap.registerPlugin(useGSAP, ScrollTrigger);

gsap.defaults({ ease: GSAP_EASE, duration: 0.6 });

/** Reads the OS preference at call time; safe during SSR. */
export function motionAllowed(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export { gsap, ScrollTrigger, useGSAP };
