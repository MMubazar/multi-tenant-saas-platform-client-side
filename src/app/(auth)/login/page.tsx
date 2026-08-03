'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft, Building2, ChevronRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError } from '@/components/form-error';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { ApiClientError, tenantStore } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { isTwoFactorChallenge } from '@/types/api';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().default(false),
});

type LoginValues = z.infer<typeof loginSchema>;

const twoFactorSchema = z.object({
  code: z.string().min(6, 'Enter the 6-digit code').max(12),
});

type TwoFactorValues = z.infer<typeof twoFactorSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, completeTwoFactor } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [challengeMethod, setChallengeMethod] = useState<'totp' | 'email'>('totp');

  /**
   * Set when the address belongs to several organizations. The server refuses to
   * guess which one, so we ask — rather than silently signing the person into
   * whichever workspace happened to sort first.
   */
  const [tenantChoices, setTenantChoices] = useState<Array<{ tenantId: string; name: string; slug: string }> | null>(
    null,
  );

  const nextPath = searchParams.get('next') ?? '/dashboard';

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const twoFactorForm = useForm<TwoFactorValues>({
    resolver: zodResolver(twoFactorSchema),
    defaultValues: { code: '' },
  });

  async function onSubmit(values: LoginValues, tenantId?: string) {
    try {
      const result = await login({
        ...values,
        tenantId: tenantId ?? tenantStore.get() ?? undefined,
      });

      if (isTwoFactorChallenge(result)) {
        setChallengeToken(result.challengeToken);
        setChallengeMethod(result.methods[0] ?? 'totp');
        return;
      }

      toast.success(`Welcome back, ${result.user.firstName}.`);
      router.replace(nextPath);
    } catch (error) {
      if (error instanceof ApiClientError) {
        const choices = error.tenantChoices;
        if (choices?.length) {
          setTenantChoices(choices);
          return;
        }

        // Field-level errors go on the inputs; everything else on the form.
        for (const [field, message] of Object.entries(error.fieldErrorMap)) {
          form.setError(field as keyof LoginValues, { message });
        }
        if (!error.fieldErrors.length) form.setError('root', { message: error.message });
        return;
      }
      form.setError('root', { message: 'Unable to sign in right now. Please try again.' });
    }
  }

  async function onVerify(values: TwoFactorValues) {
    if (!challengeToken) return;

    try {
      await completeTwoFactor(challengeToken, values.code);
      toast.success('Signed in.');
      router.replace(nextPath);
    } catch (error) {
      twoFactorForm.setError('code', {
        message: error instanceof ApiClientError ? error.message : 'That code was not accepted.',
      });
    }
  }

  if (tenantChoices) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
            <Building2 className="h-5 w-5 text-primary" aria-hidden />
          </div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Choose an organization</h1>
          <p className="text-sm text-muted-foreground">
            This address belongs to more than one workspace. Pick the one you want to sign in to.
          </p>
        </div>

        <Stagger gap={0.05} className="space-y-2">
          {tenantChoices.map((choice) => (
            <StaggerItem key={choice.tenantId}>
              <button
                type="button"
                disabled={form.formState.isSubmitting}
                onClick={() => void onSubmit(form.getValues(), choice.tenantId)}
                className="group flex w-full items-center justify-between gap-3 rounded-lg border bg-card p-3 text-left transition-[border-color,background-color,box-shadow] duration-150 ease-instrument hover:border-primary/50 hover:bg-primary/5 hover:shadow-panel disabled:opacity-60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{choice.name}</span>
                  <span className="block truncate font-mono text-xs text-muted-foreground">{choice.slug}</span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-instrument group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden
                />
              </button>
            </StaggerItem>
          ))}
        </Stagger>

        <Button type="button" variant="ghost" className="w-full" onClick={() => setTenantChoices(null)}>
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Button>
      </div>
    );
  }

  if (challengeToken) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
          </div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Two-factor verification</h1>
          <p className="text-sm text-muted-foreground">
            {challengeMethod === 'totp'
              ? 'Enter the 6-digit code from your authenticator app.'
              : 'We emailed you a 6-digit code. It expires shortly.'}
          </p>
        </div>

        <form onSubmit={twoFactorForm.handleSubmit(onVerify)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="code">Verification code</Label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={12}
              placeholder="000000"
              className="h-11 text-center font-mono text-lg font-semibold tracking-[0.45em]"
              error={Boolean(twoFactorForm.formState.errors.code)}
              {...twoFactorForm.register('code')}
            />
            <FormError message={twoFactorForm.formState.errors.code?.message} />
            <p className="text-xs text-muted-foreground">Lost your device? Enter one of your recovery codes instead.</p>
          </div>

          <Button type="submit" className="w-full" loading={twoFactorForm.formState.isSubmitting}>
            Verify and sign in
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => {
              setChallengeToken(null);
              twoFactorForm.reset();
            }}
          >
            Back to sign in
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Sign in</h1>
        <p className="text-sm text-muted-foreground">Welcome back. Enter your details to continue.</p>
      </div>

      <form onSubmit={form.handleSubmit((values) => onSubmit(values))} className="space-y-4" noValidate>
        <FormError message={form.formState.errors.root?.message} variant="banner" />

        <div className="space-y-2">
          <Label htmlFor="email" required>
            Email
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@company.com"
            error={Boolean(form.formState.errors.email)}
            {...form.register('email')}
          />
          <FormError message={form.formState.errors.email?.message} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" required>
              Password
            </Label>
            <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-10"
              error={Boolean(form.formState.errors.password)}
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-0 top-0 flex h-9 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <FormError message={form.formState.errors.password?.message} />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="rememberMe"
            checked={form.watch('rememberMe')}
            onCheckedChange={(checked) => form.setValue('rememberMe', checked === true)}
          />
          <Label htmlFor="rememberMe" className="cursor-pointer text-sm font-normal">
            Keep me signed in for 30 days
          </Label>
        </div>

        <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
          Sign in
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <LoginForm />
    </Suspense>
  );
}
