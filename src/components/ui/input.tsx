'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

/**
 * Focus tightens the border and lays a soft accent halo underneath instead of
 * drawing an offset ring. In a dense form the offset ring collides with the
 * field above it; the halo stays inside the field's own footprint.
 */
const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, error, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(
      'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1 text-sm',
      'transition-[border-color,box-shadow,background-color] duration-150 ease-instrument',
      'file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground/70',
      'hover:border-foreground/20',
      'focus:border-primary focus:shadow-focus focus:outline-none',
      'focus-visible:ring-0 focus-visible:ring-offset-0',
      'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
      error && 'border-destructive focus:border-destructive focus:shadow-[0_0_0_1px_hsl(var(--destructive)/0.5)]',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export { Input };
