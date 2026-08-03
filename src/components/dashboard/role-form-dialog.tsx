'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { FormError } from '@/components/form-error';
import { usePermissionCatalogue, useSaveRole } from '@/hooks/use-api';
import { ApiClientError } from '@/lib/api-client';
import { cn, hasPermission } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import type { Role } from '@/types/api';

const schema = z.object({
  name: z.string().min(2, 'Role name is required').max(80),
  description: z.string().max(500).optional(),
  level: z.coerce.number().int().min(1).max(1000),
});

type Values = z.infer<typeof schema>;

interface RoleFormDialogProps {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RoleFormDialog({ role, open, onOpenChange }: RoleFormDialogProps) {
  const isEdit = Boolean(role);
  const readOnly = role?.isSystem ?? false;

  const { user } = useAuth();
  const { data: catalogue } = usePermissionCatalogue();
  const saveRole = useSaveRole();

  const [selected, setSelected] = useState<Set<string>>(new Set());

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', level: 50 },
  });

  useEffect(() => {
    form.reset({
      name: role?.name ?? '',
      description: role?.description ?? '',
      // A new role must sit strictly below the creator's own authority.
      level: role?.level ?? Math.max((user?.role.level ?? 40) + 10, 50),
    });
    setSelected(new Set(role?.permissions ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, user?.role.level]);

  /** You cannot grant a permission you do not hold — enforced server-side too. */
  function canGrant(permission: string): boolean {
    return Boolean(user?.isSuperAdmin) || hasPermission(user?.permissions, permission);
  }

  function toggle(permission: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }

  function toggleGroup(permissions: string[], checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const permission of permissions) {
        if (!canGrant(permission)) continue;
        if (checked) next.add(permission);
        else next.delete(permission);
      }
      return next;
    });
  }

  async function onSubmit(values: Values) {
    if (selected.size === 0) {
      form.setError('root', { message: 'Grant at least one permission.' });
      return;
    }

    try {
      await saveRole.mutateAsync({
        id: role?.id,
        name: values.name,
        description: values.description || undefined,
        level: values.level,
        permissions: [...selected],
      });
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

  const grantsEverything = selected.has('*');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {readOnly ? 'Role permissions' : isEdit ? 'Edit role' : 'New role'}
            {readOnly ? <Lock className="h-4 w-4 text-muted-foreground" aria-label="System role" /> : null}
          </DialogTitle>
          <DialogDescription>
            {readOnly
              ? 'This is a built-in role. Its key and level are fixed, but you can review what it grants.'
              : 'Choose a name, an authority level, and exactly what this role can do.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <FormError message={form.formState.errors.root?.message} variant="banner" />

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="name" required>
                Role name
              </Label>
              <Input
                id="name"
                disabled={readOnly}
                error={Boolean(form.formState.errors.name)}
                {...form.register('name')}
              />
              <FormError message={form.formState.errors.name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="level">Authority level</Label>
              <Input id="level" type="number" min={1} max={1000} disabled={readOnly} {...form.register('level')} />
              <p className="text-xs text-muted-foreground">Lower = more authority</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={2}
              disabled={readOnly}
              placeholder="Who is this role for?"
              {...form.register('description')}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Permissions</Label>
              <Badge variant="secondary">{grantsEverything ? 'Full access' : `${selected.size} selected`}</Badge>
            </div>

            {grantsEverything ? (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
                This role holds the <span className="font-mono font-semibold">*</span> wildcard and can perform every
                action in the workspace.
              </div>
            ) : (
              <div className="max-h-72 space-y-4 overflow-y-auto scrollbar-thin rounded-lg border p-4">
                {catalogue?.map((group) => {
                  const grantable = group.permissions.filter(canGrant);
                  const allSelected = grantable.length > 0 && grantable.every((permission) => selected.has(permission));

                  return (
                    <div key={group.group} className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`group-${group.group}`}
                          checked={allSelected}
                          disabled={readOnly || grantable.length === 0}
                          onCheckedChange={(checked) => toggleGroup(group.permissions, checked === true)}
                        />
                        <Label htmlFor={`group-${group.group}`} className="cursor-pointer text-sm font-semibold">
                          {group.label}
                        </Label>
                      </div>

                      <div className="grid gap-1.5 pl-6 sm:grid-cols-2">
                        {group.permissions.map((permission) => {
                          const allowed = canGrant(permission);
                          return (
                            <div key={permission} className="flex items-center gap-2">
                              <Checkbox
                                id={permission}
                                checked={selected.has(permission)}
                                disabled={readOnly || !allowed}
                                onCheckedChange={() => toggle(permission)}
                              />
                              <Label
                                htmlFor={permission}
                                className={cn(
                                  'cursor-pointer font-mono text-xs font-normal',
                                  !allowed && 'cursor-not-allowed text-muted-foreground/50',
                                )}
                                title={allowed ? undefined : 'You cannot grant a permission you do not hold'}
                              >
                                {permission}
                              </Label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly ? (
              <Button type="submit" loading={saveRole.isPending}>
                {isEdit ? 'Save role' : 'Create role'}
              </Button>
            ) : null}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
