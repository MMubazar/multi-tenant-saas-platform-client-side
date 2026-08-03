import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatDate(value: string | Date | null | undefined, pattern = 'd MMM yyyy'): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : value;
  return isValid(date) ? format(date, pattern) : '—';
}

export function formatDateTime(value: string | Date | null | undefined): string {
  return formatDate(value, "d MMM yyyy 'at' HH:mm");
}

export function formatRelative(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : value;
  return isValid(date) ? formatDistanceToNow(date, { addSuffix: true }) : '—';
}

/** Backend stores money in minor units; never divide by 100 ad hoc in a component. */
export function formatCurrency(minorUnits: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: minorUnits % 100 === 0 ? 0 : 2,
  }).format(minorUnits / 100);
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(decimals)} ${units[index]}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

/** `-1` is the backend's sentinel for "unlimited". */
export const UNLIMITED = -1;

export function formatLimit(limit: number, formatter: (value: number) => string = formatNumber): string {
  return limit === UNLIMITED ? 'Unlimited' : formatter(limit);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function titleCase(value: string): string {
  return value.replace(/[_-]/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

/** Wildcard-aware permission check — mirrors the backend's matching rules. */
export function hasPermission(granted: string[] | undefined, required: string): boolean {
  if (!granted?.length) return false;
  if (granted.includes('*')) return true;
  if (granted.includes(required)) return true;
  const [resource] = required.split(':');
  return granted.includes(`${resource}:*`);
}

export function hasAnyPermission(granted: string[] | undefined, required: string[]): boolean {
  return required.some((permission) => hasPermission(granted, permission));
}

/** Builds a query string from a params object, dropping empty values. */
export function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) search.set(key, value.join(','));
    } else if (typeof value === 'object') {
      // Operator syntax: `createdAt[gte]=…`
      for (const [operator, operand] of Object.entries(value as Record<string, unknown>)) {
        if (operand !== undefined && operand !== null && operand !== '') {
          search.set(`${key}[${operator}]`, String(operand));
        }
      }
    } else {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `?${query}` : '';
}

export function debounce<T extends (...args: never[]) => void>(fn: T, delayMs = 300): T & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const debounced = ((...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  }) as T & { cancel: () => void };

  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
  };

  return debounced;
}

/** Converts `#4f46e5` to the `H S% L%` triple Tailwind's CSS variables expect. */
export function hexToHsl(hex: string): string | null {
  const normalised = hex.replace('#', '');
  const full =
    normalised.length === 3
      ? normalised
          .split('')
          .map((c) => c + c)
          .join('')
      : normalised;
  if (full.length !== 6) return null;

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;

  if (max === min) return `0 0% ${Math.round(lightness * 100)}%`;

  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

  let hue: number;
  if (max === r) hue = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
  else if (max === g) hue = ((b - r) / delta + 2) / 6;
  else hue = ((r - g) / delta + 4) / 6;

  return `${Math.round(hue * 360)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
}

export const STATUS_STYLES: Record<string, string> = {
  active: 'bg-success/10 text-success border-success/20',
  trialing: 'bg-accent/10 text-accent border-accent/20',
  pending: 'bg-warning/10 text-warning border-warning/20',
  planning: 'bg-muted text-muted-foreground border-border',
  on_hold: 'bg-warning/10 text-warning border-warning/20',
  completed: 'bg-success/10 text-success border-success/20',
  archived: 'bg-muted text-muted-foreground border-border',
  suspended: 'bg-destructive/10 text-destructive border-destructive/20',
  deactivated: 'bg-muted text-muted-foreground border-border',
  past_due: 'bg-warning/10 text-warning border-warning/20',
  grace: 'bg-warning/10 text-warning border-warning/20',
  canceled: 'bg-muted text-muted-foreground border-border',
  expired: 'bg-destructive/10 text-destructive border-destructive/20',
  paid: 'bg-success/10 text-success border-success/20',
  open: 'bg-accent/10 text-accent border-accent/20',
  draft: 'bg-muted text-muted-foreground border-border',
  void: 'bg-muted text-muted-foreground border-border',
  uncollectible: 'bg-destructive/10 text-destructive border-destructive/20',
};

export const PRIORITY_STYLES: Record<string, string> = {
  low: 'bg-muted text-muted-foreground border-border',
  medium: 'bg-accent/10 text-accent border-accent/20',
  high: 'bg-warning/10 text-warning border-warning/20',
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
};
