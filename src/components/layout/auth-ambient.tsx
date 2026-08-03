'use client';

import { useRef } from 'react';
import { gsap, motionAllowed, useGSAP } from '@/lib/gsap';

/**
 * The atmosphere behind the sign-in panel: a blueprint grid, two slow drifting
 * lights in the tenant's colours, and a sweep line that crosses the field every
 * few seconds.
 *
 * It reads as equipment idling — the console is powered up and waiting for you.
 * Everything here is decorative and `aria-hidden`; nothing in the sign-in flow
 * depends on it rendering.
 */
export function AuthAmbient() {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!motionAllowed()) return;

      gsap.to('[data-ambient="glow-a"]', {
        x: 70,
        y: 50,
        scale: 1.12,
        duration: 14,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });

      gsap.to('[data-ambient="glow-b"]', {
        x: -60,
        y: -40,
        scale: 1.08,
        duration: 18,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 1.5,
      });

      /*
       * The sweep is 1px tall, so a percentage translate would move it by
       * fractions of a pixel — it has to travel the container's height.
       */
      gsap.fromTo(
        '[data-ambient="sweep"]',
        { y: 0, opacity: 0 },
        {
          y: () => scope.current?.offsetHeight ?? 900,
          opacity: 1,
          duration: 7,
          ease: 'none',
          repeat: -1,
          repeatDelay: 2.5,
        },
      );
    },
    { scope },
  );

  return (
    <div ref={scope} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        data-ambient="glow-a"
        className="absolute -left-24 -top-24 h-[30rem] w-[30rem] rounded-full bg-primary/30 blur-[110px]"
      />
      <div
        data-ambient="glow-b"
        className="absolute -bottom-32 -right-24 h-[26rem] w-[26rem] rounded-full bg-accent/25 blur-[120px]"
      />

      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
          backgroundSize: '34px 34px',
        }}
      />

      <div
        data-ambient="sweep"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0"
      />
    </div>
  );
}
