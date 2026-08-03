'use client';

import Link from 'next/link';
import { useTheme } from 'next-themes';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Bell, LogOut, Menu, Moon, Settings, Sun, User as UserIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { useMarkAllRead, useNotifications, useUnreadCount } from '@/hooks/use-api';
import { SPRING } from '@/lib/motion';
import { formatRelative, initials } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

export function Topbar({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { data: unread } = useUnreadCount();
  const { data: notifications } = useNotifications({ limit: 6 });
  const markAllRead = useMarkAllRead();

  /*
   * Read position, drawn on the header's own bottom hairline. Data pages here run
   * long — an activity log or invoice history is hundreds of rows — and this is
   * the cheapest honest answer to "how much further does this go".
   */
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });

  const unreadCount = unread?.count ?? 0;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <motion.div
        style={{ scaleX: progress }}
        className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-primary"
        aria-hidden
      />

      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenSidebar} aria-label="Open navigation">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex-1" />

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform duration-500 ease-instrument dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform duration-500 ease-instrument dark:rotate-0 dark:scale-100" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="group relative"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
            >
              <Bell className="h-4 w-4 origin-top transition-transform duration-300 ease-snap group-hover:rotate-12" />
              <AnimatePresence>
                {unreadCount > 0 ? (
                  <motion.span
                    /* Keyed on the count so a new arrival springs the badge. */
                    key={unreadCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={SPRING}
                    className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-destructive-foreground ring-2 ring-background"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b px-3 py-2.5">
              <p className="eyebrow">Notifications</p>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={() => markAllRead.mutate()}
                  className="text-xs font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
                >
                  Mark all read
                </button>
              ) : null}
            </div>

            <div className="max-h-80 overflow-y-auto scrollbar-thin">
              {notifications?.data.length ? (
                <Stagger gap={0.03}>
                  {notifications.data.map((notification) => (
                    <StaggerItem key={notification.id}>
                      <div className="border-b px-3 py-2.5 transition-colors last:border-0 hover:bg-muted/60">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13px] font-medium leading-snug">{notification.title}</p>
                          {!notification.isRead ? (
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{notification.body}</p>
                        <p className="mt-1 font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                          {formatRelative(notification.createdAt)}
                        </p>
                      </div>
                    </StaggerItem>
                  ))}
                </Stagger>
              ) : (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ml-1 flex items-center gap-2 rounded-full p-0.5 ring-offset-background transition-[box-shadow,transform] duration-200 ease-instrument hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="Account menu"
            >
              <Avatar className="h-8 w-8">
                {user?.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
                <AvatarFallback className="font-mono text-xs">{initials(user?.fullName ?? '?')}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="normal-case">
              <p className="truncate text-sm font-semibold tracking-normal text-foreground">{user?.fullName}</p>
              <p className="truncate font-mono text-xs font-normal tracking-normal text-muted-foreground">
                {user?.email}
              </p>
              <Badge variant="secondary" className="mt-2">
                {user?.role.name ?? 'Member'}
              </Badge>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings?tab=profile">
                <UserIcon />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings?tab=security">
                <Settings />
                Account settings
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem destructive onClick={() => void logout()}>
              <LogOut />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
