'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Copy, Monitor, ShieldCheck, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRevokeSession, useSessions, useTenant, useUpdateBranding, useUpdateTenantSettings } from '@/hooks/use-api';
import { useEntranceSequence } from '@/hooks/use-entrance';
import { api, ApiClientError } from '@/lib/api-client';
import { formatRelative } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

const TABS = ['profile', 'security', 'organization', 'branding'] as const;
type Tab = (typeof TABS)[number];

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab') as Tab | null;

  const { user, can, refreshUser } = useAuth();
  const [tab, setTab] = useState<Tab>(requestedTab && TABS.includes(requestedTab) ? requestedTab : 'profile');

  useEffect(() => {
    if (requestedTab && TABS.includes(requestedTab)) setTab(requestedTab);
  }, [requestedTab]);

  const scope = useEntranceSequence();

  function changeTab(next: string) {
    setTab(next as Tab);
    // Keep the tab in the URL so it survives a refresh and can be linked to.
    router.replace(`/dashboard/settings?tab=${next}`, { scroll: false });
  }

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Organization"
        title="Settings"
        description="Manage your account and organization."
      />

      <Tabs data-seq value={tab} onValueChange={changeTab}>
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          {can('tenant:read') ? <TabsTrigger value="organization">Organization</TabsTrigger> : null}
          {can('tenant:settings') ? <TabsTrigger value="branding">Branding</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="profile">
          <ProfileSection onSaved={refreshUser} />
        </TabsContent>

        <TabsContent value="security">
          <SecuritySection twoFactorEnabled={user?.twoFactorEnabled ?? false} onChanged={refreshUser} />
        </TabsContent>

        {can('tenant:read') ? (
          <TabsContent value="organization">
            <OrganizationSection readOnly={!can('tenant:settings')} />
          </TabsContent>
        ) : null}

        {can('tenant:settings') ? (
          <TabsContent value="branding">
            <BrandingSection />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}

// ── Profile ───────────────────────────────────────────────────────────────

const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(80),
  lastName: z.string().min(1, 'Last name is required').max(80),
  jobTitle: z.string().max(120).optional(),
  phone: z.string().max(32).optional(),
});

function ProfileSection({ onSaved }: { onSaved: () => Promise<void> }) {
  const { user } = useAuth();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      jobTitle: '',
      phone: '',
    },
  });

  async function onSubmit(values: z.infer<typeof profileSchema>) {
    try {
      await api.patch('/profile', values);
      await onSaved();
      toast.success('Profile updated.');
    } catch (error) {
      form.setError('root', {
        message: error instanceof ApiClientError ? error.message : 'Could not save your profile.',
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your profile</CardTitle>
        <CardDescription>How you appear to the rest of your team.</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-lg space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} variant="banner" />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="firstName" required>
                First name
              </Label>
              <Input id="firstName" {...form.register('firstName')} />
              <FormError message={form.formState.errors.firstName?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName" required>
                Last name
              </Label>
              <Input id="lastName" {...form.register('lastName')} />
              <FormError message={form.formState.errors.lastName?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={user?.email ?? ''} disabled />
            <p className="text-xs text-muted-foreground">
              Contact an administrator to change the address on your account.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="jobTitle">Job title</Label>
              <Input id="jobTitle" {...form.register('jobTitle')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" type="tel" {...form.register('phone')} />
            </div>
          </div>

          <Button type="submit" loading={form.formState.isSubmitting}>
            Save profile
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ── Security ──────────────────────────────────────────────────────────────

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(10, 'Password must be at least 10 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/\d/, 'Include a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function SecuritySection({
  twoFactorEnabled,
  onChanged,
}: {
  twoFactorEnabled: boolean;
  onChanged: () => Promise<void>;
}) {
  const { data: sessions, isLoading } = useSessions();
  const revokeSession = useRevokeSession();

  const [setup, setSetup] = useState<{ qrCodeDataUrl: string; secret: string } | null>(null);
  const [otp, setOtp] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function changePassword(values: z.infer<typeof passwordSchema>) {
    try {
      await api.post('/auth/change-password', { ...values, keepCurrentSession: true });
      form.reset();
      toast.success('Password changed. Other sessions have been signed out.');
    } catch (error) {
      form.setError('root', {
        message: error instanceof ApiClientError ? error.message : 'Could not change your password.',
      });
    }
  }

  async function beginTwoFactor() {
    setBusy(true);
    try {
      const result = await api.post<{ qrCodeDataUrl: string; secret: string }>('/auth/2fa/setup');
      setSetup(result);
    } catch {
      toast.error('Could not start two-factor setup.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmTwoFactor() {
    setBusy(true);
    try {
      const result = await api.post<{ recoveryCodes: string[] }>('/auth/2fa/enable', { code: otp });
      setRecoveryCodes(result.recoveryCodes);
      setSetup(null);
      setOtp('');
      await onChanged();
      toast.success('Two-factor authentication enabled.');
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : 'That code was not accepted.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Changing your password signs out every other device.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(changePassword)} className="max-w-md space-y-4" noValidate>
            <FormError message={form.formState.errors.root?.message} variant="banner" />

            <div className="space-y-2">
              <Label htmlFor="currentPassword" required>
                Current password
              </Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                {...form.register('currentPassword')}
              />
              <FormError message={form.formState.errors.currentPassword?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" required>
                New password
              </Label>
              <Input id="newPassword" type="password" autoComplete="new-password" {...form.register('newPassword')} />
              <FormError message={form.formState.errors.newPassword?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" required>
                Confirm new password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...form.register('confirmPassword')}
              />
              <FormError message={form.formState.errors.confirmPassword?.message} />
            </div>

            <Button type="submit" loading={form.formState.isSubmitting}>
              Change password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Two-factor authentication
            {twoFactorEnabled ? <Badge variant="success">Enabled</Badge> : <Badge variant="secondary">Off</Badge>}
          </CardTitle>
          <CardDescription>Require a one-time code in addition to your password.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {recoveryCodes ? (
            <div className="space-y-3 rounded-lg border border-warning/30 bg-warning/10 p-4">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                <p className="text-sm font-medium">
                  Save these recovery codes now — they will not be shown again. Each works once.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-sm">
                {recoveryCodes.map((code) => (
                  <span key={code} className="rounded bg-background px-2 py-1">
                    {code}
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(recoveryCodes.join('\n'));
                    toast.success('Recovery codes copied.');
                  }}
                >
                  <Copy />
                  Copy codes
                </Button>
                <Button size="sm" onClick={() => setRecoveryCodes(null)}>
                  I&apos;ve saved them
                </Button>
              </div>
            </div>
          ) : setup ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Scan this with your authenticator app, then enter the 6-digit code it shows.
              </p>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={setup.qrCodeDataUrl}
                alt="Two-factor QR code"
                className="h-40 w-40 rounded-lg border bg-white p-2"
              />

              <p className="font-mono text-xs text-muted-foreground">
                Can&apos;t scan? Enter this key manually: <span className="select-all">{setup.secret}</span>
              </p>

              <div className="flex max-w-xs gap-2">
                <Input
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  placeholder="000000"
                  inputMode="numeric"
                  maxLength={6}
                  className="text-center tracking-[0.3em]"
                  aria-label="Verification code"
                />
                <Button onClick={() => void confirmTwoFactor()} loading={busy} disabled={otp.length < 6}>
                  Verify
                </Button>
              </div>

              <Button variant="ghost" size="sm" onClick={() => setSetup(null)}>
                Cancel setup
              </Button>
            </div>
          ) : twoFactorEnabled ? (
            <p className="text-sm text-muted-foreground">
              Two-factor authentication is protecting this account. Contact an administrator if you need it disabled.
            </p>
          ) : (
            <Button onClick={() => void beginTwoFactor()} loading={busy}>
              <ShieldCheck />
              Set up two-factor authentication
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>Devices currently signed in to your account.</CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <ul className="divide-y">
              {sessions?.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-start gap-3">
                    <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        {session.ip ?? 'Unknown IP'}
                        {session.isCurrent ? <Badge variant="success">This device</Badge> : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{session.userAgent ?? 'Unknown device'}</p>
                      <p className="text-xs text-muted-foreground">Last active {formatRelative(session.lastSeenAt)}</p>
                    </div>
                  </div>

                  {!session.isCurrent ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => revokeSession.mutate(session.id)}
                      aria-label="Revoke this session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Organization ──────────────────────────────────────────────────────────

function OrganizationSection({ readOnly }: { readOnly: boolean }) {
  const { data: tenant, isLoading } = useTenant();
  const updateSettings = useUpdateTenantSettings();

  if (isLoading || !tenant) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization settings</CardTitle>
        <CardDescription>Defaults and security policy for everyone in {tenant.name}.</CardDescription>
      </CardHeader>

      <CardContent className="max-w-2xl space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Workspace URL</Label>
            <Input value={tenant.slug} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Select
              value={tenant.settings.timezone}
              disabled={readOnly}
              onValueChange={(value) => updateSettings.mutate({ timezone: value })}
            >
              <SelectTrigger id="timezone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  'UTC',
                  'America/New_York',
                  'America/Los_Angeles',
                  'Europe/London',
                  'Europe/Berlin',
                  'Asia/Karachi',
                  'Asia/Singapore',
                  'Australia/Sydney',
                ].map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-4 border-t pt-4">
          <p className="text-sm font-semibold">Security policy</p>

          <SettingToggle
            id="enforceTwoFactor"
            label="Require two-factor authentication"
            description="Every member must complete a second factor at sign-in."
            checked={tenant.settings.enforceTwoFactor}
            disabled={readOnly}
            onChange={(checked) => updateSettings.mutate({ enforceTwoFactor: checked })}
          />

          <SettingToggle
            id="requireSymbol"
            label="Require a symbol in passwords"
            description="Adds a symbol to the minimum password requirements."
            checked={tenant.settings.passwordPolicy.requireSymbol}
            disabled={readOnly}
            onChange={(checked) =>
              updateSettings.mutate({ passwordPolicy: { ...tenant.settings.passwordPolicy, requireSymbol: checked } })
            }
          />

          <div className="space-y-2">
            <Label htmlFor="minLength">Minimum password length</Label>
            <Input
              id="minLength"
              type="number"
              min={8}
              max={128}
              defaultValue={tenant.settings.passwordPolicy.minLength}
              disabled={readOnly}
              className="max-w-[120px]"
              onBlur={(event) => {
                const value = Number(event.target.value);
                if (value >= 8 && value <= 128 && value !== tenant.settings.passwordPolicy.minLength) {
                  updateSettings.mutate({ passwordPolicy: { ...tenant.settings.passwordPolicy, minLength: value } });
                }
              }}
            />
          </div>
        </div>

        <div className="space-y-4 border-t pt-4">
          <p className="text-sm font-semibold">Notifications</p>

          <SettingToggle
            id="billingAlerts"
            label="Billing alerts"
            description="Email the owner about failed payments and upcoming renewals."
            checked={tenant.settings.notifications.billingAlerts}
            disabled={readOnly}
            onChange={(checked) =>
              updateSettings.mutate({ notifications: { ...tenant.settings.notifications, billingAlerts: checked } })
            }
          />

          <SettingToggle
            id="weeklyDigest"
            label="Weekly digest"
            description="A Monday summary of workspace activity."
            checked={tenant.settings.notifications.weeklyDigest}
            disabled={readOnly}
            onChange={(checked) =>
              updateSettings.mutate({ notifications: { ...tenant.settings.notifications, weeklyDigest: checked } })
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

function SettingToggle({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-0.5">
        <Label htmlFor={id} className="cursor-pointer">
          {label}
        </Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}

// ── Branding ──────────────────────────────────────────────────────────────

function BrandingSection() {
  const { data: tenant, isLoading } = useTenant();
  const updateBranding = useUpdateBranding();
  const [primaryColor, setPrimaryColor] = useState('');

  useEffect(() => {
    if (tenant) setPrimaryColor(tenant.branding.primaryColor);
  }, [tenant]);

  if (isLoading || !tenant) return <Skeleton className="h-64 rounded-xl" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Branding</CardTitle>
        <CardDescription>Your logo and colours appear across the app and in emails.</CardDescription>
      </CardHeader>

      <CardContent className="max-w-lg space-y-4">
        <div className="space-y-2">
          <Label htmlFor="logoUrl">Logo URL</Label>
          <Input
            id="logoUrl"
            type="url"
            placeholder="https://cdn.example.com/logo.png"
            defaultValue={tenant.branding.logoUrl ?? ''}
            onBlur={(event) => {
              const value = event.target.value.trim();
              if (value !== (tenant.branding.logoUrl ?? '')) {
                updateBranding.mutate({ logoUrl: value || null });
              }
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="primaryColor">Primary colour</Label>
          <div className="flex items-center gap-2">
            <input
              id="primaryColor"
              type="color"
              value={primaryColor}
              onChange={(event) => setPrimaryColor(event.target.value)}
              className="h-9 w-14 cursor-pointer rounded-md border border-input bg-background p-1"
            />
            <Input
              value={primaryColor}
              onChange={(event) => setPrimaryColor(event.target.value)}
              className="max-w-[140px] font-mono"
              aria-label="Primary colour hex value"
            />
            <Button
              variant="outline"
              disabled={primaryColor === tenant.branding.primaryColor}
              loading={updateBranding.isPending}
              onClick={() => updateBranding.mutate({ primaryColor })}
            >
              Apply
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Applied immediately across the interface after saving.</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <SettingsContent />
    </Suspense>
  );
}
