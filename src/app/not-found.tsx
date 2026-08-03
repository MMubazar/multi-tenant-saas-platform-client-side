import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="panel-grid flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="metric text-[56px] leading-none text-primary/25">404</p>

      <div className="space-y-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">This page doesn&apos;t exist</h1>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          It may have moved, or you may not have access to it in this workspace.
        </p>
      </div>

      <Button asChild className="mt-1">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}
