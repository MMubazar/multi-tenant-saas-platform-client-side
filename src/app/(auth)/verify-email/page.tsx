'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api, ApiClientError } from '@/lib/api-client';

type State = { status: 'verifying' } | { status: 'success'; email: string } | { status: 'error'; message: string };

function VerifyEmail() {
  const token = useSearchParams().get('token') ?? '';
  const [state, setState] = useState<State>({ status: 'verifying' });
  // React 18 StrictMode double-invokes effects in dev; the token is single-use,
  // so guard against firing the request twice.
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    if (!token) {
      setState({ status: 'error', message: 'This verification link is missing its token.' });
      return;
    }

    api
      .post<{ email: string }>('/auth/verify-email', { token })
      .then((result) => setState({ status: 'success', email: result.email }))
      .catch((error) =>
        setState({
          status: 'error',
          message: error instanceof ApiClientError ? error.message : 'We could not verify this link.',
        }),
      );
  }, [token]);

  if (state.status === 'verifying') {
    return (
      <div className="space-y-4 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Verifying your email address…</p>
      </div>
    );
  }

  if (state.status === 'success') {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-success/20 bg-success/10">
          <CheckCircle2 className="h-6 w-6 text-success" aria-hidden />
        </div>
        <div className="space-y-2">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Email verified</h1>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{state.email}</span> is confirmed. You have full access now.
          </p>
        </div>
        <Button asChild className="w-full">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10">
        <XCircle className="h-6 w-6 text-destructive" aria-hidden />
      </div>
      <div className="space-y-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Verification failed</h1>
        <p className="text-sm text-muted-foreground">{state.message}</p>
      </div>
      <Button asChild variant="outline" className="w-full">
        <Link href="/dashboard">Continue to dashboard</Link>
      </Button>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <VerifyEmail />
    </Suspense>
  );
}
