'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormError } from '@/components/form-error';
import { api, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import type { CurrentUser } from '@/types/api';

const schema = z
  .object({
    firstName: z.string().min(1, 'First name is required').max(80),
    lastName: z.string().min(1, 'Last name is required').max(80),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/\d/, 'Include a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type Values = z.infer<typeof schema>;

function AcceptInviteForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const { setSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', password: '', confirmPassword: '' },
  });

  async function onSubmit(values: Values) {
    try {
      const result = await api.post<{ user: CurrentUser; tokens: { accessToken: string } }>('/auth/accept-invite', {
        token,
        ...values,
      });

      setSession(result.tokens.accessToken, result.user);
      toast.success(`Welcome to the team, ${result.user.firstName}.`);
      router.replace('/dashboard');
    } catch (error) {
      form.setError('root', {
        message: error instanceof ApiClientError ? error.message : 'This invitation could not be accepted.',
      });
    }
  }

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Invalid invitation</h1>
        <p className="text-sm text-muted-foreground">Ask your administrator to resend the invite.</p>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Accept your invitation</h1>
        <p className="text-sm text-muted-foreground">Set your name and a password to activate your account.</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormError message={form.formState.errors.root?.message} variant="banner" />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="firstName" required>
              First name
            </Label>
            <Input
              id="firstName"
              autoFocus
              autoComplete="given-name"
              error={Boolean(form.formState.errors.firstName)}
              {...form.register('firstName')}
            />
            <FormError message={form.formState.errors.firstName?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName" required>
              Last name
            </Label>
            <Input
              id="lastName"
              autoComplete="family-name"
              error={Boolean(form.formState.errors.lastName)}
              {...form.register('lastName')}
            />
            <FormError message={form.formState.errors.lastName?.message} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" required>
            Password
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="pr-10"
              error={Boolean(form.formState.errors.password)}
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-0 top-0 flex h-9 w-10 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <FormError message={form.formState.errors.password?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword" required>
            Confirm password
          </Label>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            error={Boolean(form.formState.errors.confirmPassword)}
            {...form.register('confirmPassword')}
          />
          <FormError message={form.formState.errors.confirmPassword?.message} />
        </div>

        <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
          Activate account
        </Button>
      </form>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <AcceptInviteForm />
    </Suspense>
  );
}
