'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormError } from '@/components/form-error';
import { useChangeUserRole, useCreateUser, useUpdateUser } from '@/hooks/use-api';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import type { Role, User } from '@/types/api';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required').max(80),
  lastName: z.string().min(1, 'Last name is required').max(80),
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  jobTitle: z.string().max(120).optional(),
  phone: z.string().max(32).optional(),
  roleId: z.string().min(1, 'Choose a role'),
  sendInvite: z.boolean().default(true),
});

type Values = z.infer<typeof schema>;

interface UserFormDialogProps {
  /** `null` opens the dialog in create mode. */
  user: User | null;
  roles: Role[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormDialog({ user, roles, open, onOpenChange }: UserFormDialogProps) {
  const isEdit = Boolean(user);
  const { user: currentUser } = useAuth();

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const changeRole = useChangeUserRole();

  /**
   * You may only assign roles strictly below your own authority level. The
   * server enforces this too; filtering here keeps the UI from offering an
   * option that is guaranteed to be rejected.
   */
  const assignableRoles = roles.filter(
    (role) => currentUser?.isSuperAdmin || role.level > (currentUser?.role.level ?? 999),
  );

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      jobTitle: '',
      phone: '',
      roleId: '',
      sendInvite: true,
    },
  });

  useEffect(() => {
    form.reset({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
      jobTitle: user?.jobTitle ?? '',
      phone: user?.phone ?? '',
      roleId: user?.role?.id ?? assignableRoles.find((role) => role.isDefault)?.id ?? assignableRoles[0]?.id ?? '',
      sendInvite: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, roles.length]);

  async function onSubmit(values: Values) {
    try {
      if (isEdit && user) {
        await updateUser.mutateAsync({
          id: user.id,
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          jobTitle: values.jobTitle || null,
          phone: values.phone || null,
        });

        // Role changes revoke sessions, so they go through a dedicated endpoint.
        if (values.roleId !== user.role?.id) {
          await changeRole.mutateAsync({ id: user.id, roleId: values.roleId });
        }
      } else {
        await createUser.mutateAsync(values);
      }

      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        for (const [field, message] of Object.entries(error.fieldErrorMap)) {
          form.setError(field as keyof Values, { message });
        }
        if (!error.fieldErrors.length) form.setError('root', { message: error.message });
      }
    }
  }

  const isSubmitting = createUser.isPending || updateUser.isPending || changeRole.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit member' : 'Invite a team member'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update their details or change their role.'
              : 'They will receive an email invitation to set their password and join.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} variant="banner" />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="firstName" required>
                First name
              </Label>
              <Input id="firstName" error={Boolean(form.formState.errors.firstName)} {...form.register('firstName')} />
              <FormError message={form.formState.errors.firstName?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName" required>
                Last name
              </Label>
              <Input id="lastName" error={Boolean(form.formState.errors.lastName)} {...form.register('lastName')} />
              <FormError message={form.formState.errors.lastName?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" required>
              Email
            </Label>
            <Input id="email" type="email" error={Boolean(form.formState.errors.email)} {...form.register('email')} />
            <FormError message={form.formState.errors.email?.message} />
            {isEdit ? (
              <p className="text-xs text-muted-foreground">
                Changing the address requires the member to verify it again.
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="jobTitle">Job title</Label>
              <Input id="jobTitle" placeholder="Product Manager" {...form.register('jobTitle')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" type="tel" placeholder="+1 555 000 0000" {...form.register('phone')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="roleId" required>
              Role
            </Label>
            <Select
              value={form.watch('roleId')}
              onValueChange={(value) => form.setValue('roleId', value, { shouldValidate: true })}
            >
              <SelectTrigger id="roleId">
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent>
                {assignableRoles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormError message={form.formState.errors.roleId?.message} />
            {isEdit && form.watch('roleId') !== user?.role?.id ? (
              <p className="text-xs text-warning">Changing the role signs this member out of all active sessions.</p>
            ) : null}
          </div>

          {!isEdit ? (
            <div className="flex items-start gap-2 rounded-lg bg-muted/60 p-3">
              <Checkbox
                id="sendInvite"
                className="mt-0.5"
                checked={form.watch('sendInvite')}
                onCheckedChange={(checked) => form.setValue('sendInvite', checked === true)}
              />
              <Label htmlFor="sendInvite" className="cursor-pointer text-sm font-normal leading-snug">
                Send an email invitation now
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Uncheck to create the account without notifying them yet.
                </span>
              </Label>
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Send invitation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
