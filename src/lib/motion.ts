import type { Transition, Variants } from 'framer-motion';

/**
 * One motion vocabulary for the whole console.
 *
 * The division of labour: Framer Motion owns anything tied to React's
 * lifecycle — presence, layout, gesture. GSAP owns orchestrated sequences,
 * counting figures and scroll triggers. Both read their timing from here so a
 * route transition and a stat-card entrance feel like the same instrument.
 */

/** Matches `ease-instrument` in the Tailwind config and `power3.out` in GSAP. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Slight overshoot. For things that snap into place, never for things that fade. */
export const EASE_SNAP = [0.34, 1.4, 0.64, 1] as const;

export const DURATION = {
  /** Hover, press, colour changes. */
  instant: 0.12,
  /** Menus, tooltips, badges. */
  quick: 0.18,
  /** The default: panels, rows, route changes. */
  base: 0.32,
  /** Entrance sequences and figure counting. */
  slow: 0.6,
} as const;

export const SPRING: Transition = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 };

/** The sliding indicators — snappier than a panel, still settled. */
export const SPRING_RAIL: Transition = { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE } },
  exit: { opacity: 0, y: -6, transition: { duration: DURATION.quick, ease: 'easeIn' } },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: DURATION.base, ease: EASE } },
  exit: { opacity: 0, transition: { duration: DURATION.quick } },
};

/** Rows arrive from the left so a list reads as filling in, not popping. */
export const slideIn: Variants = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE } },
  exit: { opacity: 0, x: 12, height: 0, transition: { duration: DURATION.quick, ease: 'easeIn' } },
};

/**
 * Parent/child pair. Stagger is deliberately tight — 40ms reads as one gesture,
 * 150ms reads as a queue of separate animations.
 */
export function staggerParent(stagger = 0.04, delay = 0): Variants {
  return {
    hidden: {},
    visible: { transition: { staggerChildren: stagger, delayChildren: delay } },
  };
}

export const staggerChild: Variants = fadeUp;

/** Card hover: a hairline lift, not a bounce. */
export const hoverLift = {
  whileHover: { y: -2, transition: { duration: DURATION.instant, ease: EASE } },
  whileTap: { y: 0, scale: 0.995 },
} as const;

/**
 * GSAP's ease string equivalent of `EASE`. Kept as a constant so a change to
 * the curve doesn't have to be hunted down across timelines.
 */
export const GSAP_EASE = 'power3.out';
