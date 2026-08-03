'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError } from '@/components/form-error';
import { api, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/utils';
import type { CurrentUser } from '@/types/api';

/**
 * Mirrors the backend's baseline password rule. Duplicating it client-side is
 * intentional — it turns a round trip into instant feedback. The server rule
 * remains authoritative and additionally applies the tenant's own policy.
 */
const passwordRules = [
  { label: 'At least 10 characters', test: (value: string) => value.length >= 10 },
  { label: 'One uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'One lowercase letter', test: (value: string) => /[a-z]/.test(value) },
  { label: 'One number', test: (value: string) => /\d/.test(value) },
];

const registerSchema = z
  .object({
    companyName: z.string().min(2, 'Company name is required').max(160),
    firstName: z.string().min(1, 'First name is required').max(80),
    lastName: z.string().min(1, 'Last name is required').max(80),
    email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/\d/, 'Include a number'),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms to continue' }) }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      companyName: '',
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false as unknown as true,
    },
  });

  const password = form.watch('password') ?? '';

  async function onSubmit(values: RegisterValues) {
    try {
      const result = await api.post<{ user: CurrentUser; tokens: { accessToken: string } }>('/auth/signup', values);
      setSession(result.tokens.accessToken, result.user);

      toast.success('Workspace created. Check your inbox to verify your email.');
      router.replace('/dashboard');
    } catch (error) {
      if (error instanceof ApiClientError) {
        for (const [field, message] of Object.entries(error.fieldErrorMap)) {
          form.setError(field as keyof RegisterValues, { message });
        }
        if (!error.fieldErrors.length) form.setError('root', { message: error.message });
        return;
      }
      form.setError('root', { message: 'Unable to create your account right now.' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Create your workspace</h1>
        <p className="text-sm text-muted-foreground">Start with a 14-day trial. No card required.</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormError message={form.formState.errors.root?.message} variant="banner" />

        <div className="space-y-2">
          <Label htmlFor="companyName" required>
            Company name
          </Label>
          <Input
            id="companyName"
            autoFocus
            autoComplete="organization"
            placeholder="Acme Corporation"
            error={Boolean(form.formState.errors.companyName)}
            {...form.register('companyName')}
          />
          <FormError message={form.formState.errors.companyName?.message} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="firstName" required>
              First name
            </Label>
            <Input
              id="firstName"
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
          <Label htmlFor="email" required>
            Work email
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            error={Boolean(form.formState.errors.email)}
            {...form.register('email')}
          />
          <FormError message={form.formState.errors.email?.message} />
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
              className="absolute right-0 top-0 flex h-9 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {password ? (
            <ul className="grid grid-cols-2 gap-1 pt-1">
              {passwordRules.map((rule) => {
                const passed = rule.test(password);
                return (
                  <li
                    key={rule.label}
                    className={cn(
                      'flex items-center gap-1.5 text-xs',
                      passed ? 'text-success' : 'text-muted-foreground',
                    )}
                  >
                    <Check className={cn('h-3 w-3', !passed && 'opacity-30')} aria-hidden />
                    {rule.label}
                  </li>
                );
              })}
            </ul>
          ) : null}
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

        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <Checkbox
              id="acceptTerms"
              className="mt-0.5"
              checked={form.watch('acceptTerms')}
              onCheckedChange={(checked) =>
                form.setValue('acceptTerms', (checked === true) as true, { shouldValidate: true })
              }
            />
            <Label htmlFor="acceptTerms" className="cursor-pointer text-sm font-normal leading-snug">
              I agree to the Terms of Service and Privacy Policy
            </Label>
          </div>
          <FormError message={form.formState.errors.acceptTerms?.message} />
        </div>

        <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
          Create workspace
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
