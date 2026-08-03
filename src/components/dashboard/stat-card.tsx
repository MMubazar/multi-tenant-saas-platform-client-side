'use client';

import type { LucideIcon } from 'lucide-react';
import { CountUp } from '@/components/motion/count-up';
import { GaugeRail } from '@/components/motion/gauge-rail';
import { Card, CardContent } from '@/components/ui/card';
import { cn, formatNumber } from '@/lib/utils';

interface StatCardProps {
  label: string;
  /** The raw figure. Counting needs a number, not a pre-formatted string. */
  value: number;
  /** How to render the figure. Defaults to a thousands-separated integer. */
  format?: (value: number) => string;
  icon: LucideIcon;
  hint?: string;
  /** 0–100, or null when the underlying limit is unlimited. */
  progress?: number | null;
  progressLabel?: string;
  /**
   * Fixes the gauge colour. Leave unset for anything measured against a plan
   * limit — the rail escalates to warning and destructive on its own. Set it
   * when a high reading is good news (work completed, revenue collected), where
   * turning the bar red would be exactly the wrong signal.
   */
  gaugeTone?: 'primary' | 'success';
  tone?: 'default' | 'success' | 'warning' | 'destructive';
  /** Offsets the count so a row of cards reads left to right. */
  delaySeconds?: number;
}

const TONE_STYLES: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'border-primary/20 bg-primary/10 text-primary',
  success: 'border-success/20 bg-success/10 text-success',
  warning: 'border-warning/20 bg-warning/10 text-warning',
  destructive: 'border-destructive/20 bg-destructive/10 text-destructive',
};

/**
 * The readout the whole console is built around: a mono micro-caps label, a
 * figure that counts to its value, and — where a plan limit exists — a segmented
 * gauge showing how much headroom is left.
 *
 * The gauge only appears when there is a real limit to read against. On an
 * unlimited plan the card stays quiet rather than showing a bar at 0%.
 */
export function StatCard({
  label,
  value,
  format = formatNumber,
  icon: Icon,
  hint,
  progress,
  progressLabel,
  gaugeTone,
  tone = 'default',
  delaySeconds = 0,
}: StatCardProps) {
  const hasGauge = progress !== null && progress !== undefined;

  return (
    <Card className="group relative overflow-hidden">
      {/* Accent wash that warms on hover — the card's only decoration. */}
      <span
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-primary/[0.07] opacity-0 blur-2xl transition-opacity duration-500 ease-instrument group-hover:opacity-100"
        aria-hidden
      />

      <CardContent className="relative space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="eyebrow pt-0.5">{label}</p>
          <span
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-transform duration-300 ease-snap group-hover:-translate-y-0.5',
              TONE_STYLES[tone],
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        </div>

        <div className="space-y-1">
          <p className="metric truncate text-[28px] leading-none">
            <CountUp value={value} format={format} delaySeconds={delaySeconds} />
          </p>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>

        {hasGauge ? (
          <div className="space-y-2">
            <GaugeRail value={progress} size="sm" tone={gaugeTone} label={progressLabel ?? `${label} usage`} />
            {progressLabel ? <p className="eyebrow">{progressLabel}</p> : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
