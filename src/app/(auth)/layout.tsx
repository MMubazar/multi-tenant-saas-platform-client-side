import Link from 'next/link';
import { ShieldCheck, Users, Zap } from 'lucide-react';
import { AuthAmbient } from '@/components/layout/auth-ambient';
import { PageTransition } from '@/components/motion/page-transition';
import { Stagger, StaggerItem } from '@/components/motion/stagger';

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'Enterprise SaaS Platform';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Isolated by design',
    body: 'Every request is scoped to your organization at the data layer.',
  },
  { icon: Users, title: 'Granular roles', body: 'Build your own roles and permission sets — no rigid tiers.' },
  { icon: Zap, title: 'Built to scale', body: 'Redis-backed sessions, cached reads and indexed queries throughout.' },
];

/**
 * Split layout: the form owns the right column at every breakpoint, and the
 * marketing panel is hidden below `lg` so small screens are form-first.
 *
 * The panel is dark in both themes on purpose. It is a lit instrument face
 * rather than a page surface, and the contrast against the plain form column is
 * what gives the sign-in screen its shape.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[hsl(222_34%_7%)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <AuthAmbient />

        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-white/10 font-mono text-xs font-bold">
            {APP_NAME.slice(0, 1).toUpperCase()}
          </span>
          <span className="text-sm font-semibold tracking-[-0.01em]">{APP_NAME}</span>
        </Link>

        <Stagger gap={0.09} delay={0.15} className="relative space-y-9">
          <StaggerItem>
            <p className="eyebrow text-white/50">Multi-tenant control plane</p>
            <h1 className="mt-3 max-w-md text-[34px] font-semibold leading-[1.15] tracking-[-0.03em]">
              Run every tenant from one console.
            </h1>
          </StaggerItem>

          <StaggerItem>
            <ul className="space-y-5">
              {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/[0.07]">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-white/60">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </StaggerItem>
        </Stagger>

        <p className="eyebrow relative text-white/40">
          &copy; {new Date().getFullYear()} {APP_NAME}
        </p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <PageTransition className="w-full max-w-sm">{children}</PageTransition>
      </main>
    </div>
  );
}
