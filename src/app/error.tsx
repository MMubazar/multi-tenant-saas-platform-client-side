'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Surfaced in the browser console and picked up by any error reporter.
    console.error('Unhandled application error:', error);
  }, [error]);

  return (
    <div className="panel-grid flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10">
        <AlertTriangle className="h-5 w-5 text-destructive" />
      </div>

      <div className="space-y-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Something went wrong</h1>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          An unexpected error occurred. Try again — if it keeps happening, contact support.
        </p>
      </div>

      {/* The digest is the only handle support has on this failure, so it gets mono. */}
      {error.digest ? (
        <p className="rounded-md border bg-muted/50 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          ref {error.digest}
        </p>
      ) : null}

      <Button onClick={reset} className="mt-1">
        Try again
      </Button>
    </div>
  );
}
