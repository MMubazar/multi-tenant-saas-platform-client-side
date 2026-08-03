'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, error, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-input bg-card px-3 py-2 text-sm',
      'transition-[border-color,box-shadow] duration-150 ease-instrument',
      'placeholder:text-muted-foreground/70 hover:border-foreground/20',
      'focus:border-primary focus:shadow-focus focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0',
      'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
      error && 'border-destructive focus:border-destructive focus:shadow-[0_0_0_1px_hsl(var(--destructive)/0.5)]',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Textarea };
