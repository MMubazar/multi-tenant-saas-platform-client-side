import { Badge } from '@/components/ui/badge';
import { cn, PRIORITY_STYLES, STATUS_STYLES, titleCase } from '@/lib/utils';

interface StatusBadgeProps {
  value: string;
  kind?: 'status' | 'priority';
  className?: string;
}

/** Single source of truth for how a status string is coloured across the app. */
export function StatusBadge({ value, kind = 'status', className }: StatusBadgeProps) {
  const palette = kind === 'priority' ? PRIORITY_STYLES : STATUS_STYLES;
  const style = palette[value] ?? 'bg-muted text-muted-foreground border-border';

  return (
    <Badge variant="outline" className={cn('border', style, className)}>
      {/* Inherits the label's colour, so the dot can never drift out of sync. */}
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-80" aria-hidden />
      {titleCase(value)}
    </Badge>
  );
}
