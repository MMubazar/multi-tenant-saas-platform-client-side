import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FormErrorProps {
  message?: string;
  /** `inline` sits under a field; `banner` sits above the form. */
  variant?: 'inline' | 'banner';
  className?: string;
}

/**
 * `role="alert"` so screen readers announce validation failures as they appear
 * rather than leaving them silent next to a visually-red input.
 */
export function FormError({ message, variant = 'inline', className }: FormErrorProps) {
  if (!message) return null;

  if (variant === 'banner') {
    return (
      <div
        role="alert"
        className={cn(
          'flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive',
          className,
        )}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <p role="alert" className={cn('text-xs font-medium text-destructive', className)}>
      {message}
    </p>
  );
}
