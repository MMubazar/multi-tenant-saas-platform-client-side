'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Building2,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DURATION, SPRING_RAIL } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'SaaS Platform';

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** Hidden entirely when the user lacks this permission. */
  permission?: string;
}

interface NavSection {
  label?: string;
  items: NavItem[];
}

const SECTIONS: NavSection[] = [
  {
    items: [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard, permission: 'analytics:read' }],
  },
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard/projects', label: 'Projects', icon: FolderKanban, permission: 'project:read' },
      { href: '/dashboard/files', label: 'Files', icon: Upload, permission: 'file:read' },
      { href: '/dashboard/users', label: 'Team', icon: Users, permission: 'user:read' },
      { href: '/dashboard/roles', label: 'Roles', icon: ShieldCheck, permission: 'role:read' },
    ],
  },
  {
    label: 'Organization',
    items: [
      { href: '/dashboard/billing', label: 'Billing', icon: CreditCard, permission: 'billing:read' },
      { href: '/dashboard/activity', label: 'Activity', icon: Activity, permission: 'activity:read' },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Navigation is permission-filtered rather than permission-disabled: showing a
 * user a link they will be 403'd on is worse than not showing it at all.
 *
 * The active marker is a single shared-layout element, so changing page slides
 * it from the old item to the new one. One object moving is easier to follow
 * than one highlight switching off while another switches on — and it makes the
 * relationship between where you were and where you are legible.
 */
export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { can, tenant } = useAuth();

  const visibleSections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.permission || can(item.permission)),
  })).filter((section) => section.items.length > 0);

  const isLive = tenant?.subscriptionStatus === 'active' || tenant?.subscriptionStatus === 'trialing';

  return (
    <>
      {/* Mobile scrim */}
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION.quick }}
            className="fixed inset-0 z-40 bg-[hsl(var(--shadow)/0.5)] backdrop-blur-sm lg:hidden"
            onClick={onClose}
            aria-hidden
          />
        ) : null}
      </AnimatePresence>

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card',
          'transition-transform duration-300 ease-instrument lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <Link href="/dashboard" className="group flex items-center gap-2.5 overflow-hidden rounded-md">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-primary/25 bg-primary/10 font-mono text-xs font-bold text-primary transition-transform duration-300 ease-snap group-hover:scale-105">
              {(tenant?.name ?? APP_NAME).slice(0, 1).toUpperCase()}
            </span>
            <span className="truncate text-[13px] font-semibold tracking-[-0.01em]">{tenant?.name ?? APP_NAME}</span>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto scrollbar-thin p-3" aria-label="Main navigation">
          {visibleSections.map((section, index) => (
            <div key={section.label ?? index} className="space-y-1">
              {section.label ? <p className="eyebrow px-3 pb-2">{section.label}</p> : null}

              {section.items.map((item) => {
                // Exact match for the index route, prefix match for the rest,
                // so /dashboard does not stay highlighted on every child page.
                const isActive = item.href === '/dashboard' ? pathname === item.href : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium',
                      'transition-colors duration-150 ease-instrument',
                      isActive ? 'text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="sidebar-active-item"
                        transition={SPRING_RAIL}
                        className="absolute inset-0 rounded-lg bg-primary/10 shadow-[inset_2px_0_0_0_hsl(var(--primary))]"
                        aria-hidden
                      />
                    ) : null}

                    <item.icon
                      className={cn(
                        'relative h-4 w-4 shrink-0 transition-transform duration-300 ease-snap',
                        !isActive && 'group-hover:scale-110',
                      )}
                      aria-hidden
                    />
                    <span className="relative">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {tenant ? (
          <div className="shrink-0 border-t p-3">
            <div className="rounded-lg border bg-muted/40 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <p className="truncate font-mono text-xs font-medium">{tenant.slug}</p>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    isLive ? 'bg-success' : 'bg-warning',
                    /* Only pulses while the subscription is healthy. */
                    isLive && 'motion-safe:animate-pulse',
                  )}
                  aria-hidden
                />
                <p className="eyebrow truncate">
                  {tenant.planKey ?? 'free'} · {tenant.subscriptionStatus.replace('_', ' ')}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </aside>
    </>
  );
}
