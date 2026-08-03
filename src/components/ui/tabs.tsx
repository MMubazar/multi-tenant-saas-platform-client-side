'use client';

import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { LayoutGroup, motion } from 'framer-motion';
import { SPRING_RAIL } from '@/lib/motion';
import { cn } from '@/lib/utils';

/**
 * Radix keeps the selected tab in its own state and exposes it only as a
 * `data-state` attribute, which a sibling element can't read. Mirroring the
 * value in a context lets the active trigger render the shared-layout pill that
 * slides between tabs — the selection moves rather than blinking from one place
 * to another.
 */
interface TabsContextValue {
  value: string | undefined;
  /** Unique per list, so two tab sets on one page don't animate into each other. */
  groupId: string;
}

const TabsContext = React.createContext<TabsContextValue>({ value: undefined, groupId: 'tabs' });

type TabsProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>;

const Tabs = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Root>, TabsProps>(
  ({ value, defaultValue, onValueChange, ...props }, ref) => {
    const groupId = React.useId();
    const [internal, setInternal] = React.useState(defaultValue);
    const active = value ?? internal;

    const handleChange = React.useCallback(
      (next: string) => {
        setInternal(next);
        onValueChange?.(next);
      },
      [onValueChange],
    );

    return (
      <TabsContext.Provider value={{ value: active, groupId }}>
        <TabsPrimitive.Root
          ref={ref}
          value={value}
          defaultValue={defaultValue}
          onValueChange={handleChange}
          {...props}
        />
      </TabsContext.Provider>
    );
  },
);
Tabs.displayName = 'Tabs';

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, ref) => {
  const { groupId } = React.useContext(TabsContext);

  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-0.5 rounded-lg border bg-muted/60 p-1 text-muted-foreground',
        className,
      )}
      {...props}
    >
      <LayoutGroup id={groupId}>{children}</LayoutGroup>
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, children, value, ...props }, ref) => {
  const { value: active, groupId } = React.useContext(TabsContext);
  const isActive = active === value;

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      className={cn(
        'relative inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-[13px] font-medium',
        'transition-colors duration-150 ease-instrument hover:text-foreground',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:text-foreground',
        className,
      )}
      {...props}
    >
      {isActive ? (
        <motion.span
          layoutId={`${groupId}-tab-pill`}
          transition={SPRING_RAIL}
          className="absolute inset-0 rounded-md border border-border/70 bg-card shadow-panel"
          aria-hidden
        />
      ) : null}
      <span className="relative z-10">{children}</span>
    </TabsPrimitive.Trigger>
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn('mt-4 focus-visible:outline-none', 'data-[state=active]:animate-fade-in', className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
