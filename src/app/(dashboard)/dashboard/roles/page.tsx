'use client';

import { useMemo, useState } from 'react';
import { Lock, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { RoleFormDialog } from '@/components/dashboard/role-form-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useDeleteRole, useRolesWithCounts } from '@/hooks/use-api';
import { useEntranceSequence } from '@/hooks/use-entrance';
import { useAuth } from '@/providers/auth-provider';
import type { Role } from '@/types/api';

export default function RolesPage() {
  const { can, user } = useAuth();
  const { data: roles, isLoading } = useRolesWithCounts();

  const scope = useEntranceSequence(!isLoading);
  const deleteRole = useDeleteRole();

  const [editing, setEditing] = useState<Role | null | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<Role | null>(null);

  const fallbackRole = useMemo(() => roles?.find((role) => role.isDefault) ?? null, [roles]);

  /** A role may only be managed by someone with strictly higher authority. */
  function canManage(role: Role): boolean {
    if (user?.isSuperAdmin) return true;
    return role.level > (user?.role.level ?? 999);
  }

  if (isLoading) {
    return (
      <>
        <Skeleton className="h-9 w-40" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-56 rounded-xl" />
          ))}
        </div>
      </>
    );
  }

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Workspace"
        title="Roles & permissions"
        description="Define exactly what each group of people can do."
        actions={
          can('role:create') ? (
            <Button onClick={() => setEditing(null)}>
              <Plus />
              New role
            </Button>
          ) : null
        }
      />

      {roles?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => {
            const manageable = canManage(role);
            const grantsEverything = role.permissions.includes('*');

            return (
              <Card key={role.id} data-seq className="flex flex-col">
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      {role.name}
                      {role.isSystem ? (
                        <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="System role" />
                      ) : null}
                    </CardTitle>
                    <Badge variant="secondary" className="shrink-0">
                      Level {role.level}
                    </Badge>
                  </div>

                  <CardDescription className="line-clamp-2">
                    {role.description ?? 'No description provided.'}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Users className="h-3.5 w-3.5" aria-hidden />
                      {role.userCount ?? 0} member{role.userCount === 1 ? '' : 's'}
                      {role.isDefault ? (
                        <Badge variant="outline" className="ml-1">
                          Default
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {grantsEverything ? (
                        <Badge variant="default">Full access</Badge>
                      ) : (
                        <>
                          {role.permissions.slice(0, 5).map((permission) => (
                            <Badge key={permission} variant="outline" className="font-mono text-[10px]">
                              {permission}
                            </Badge>
                          ))}
                          {role.permissions.length > 5 ? (
                            <Badge variant="secondary" className="text-[10px]">
                              +{role.permissions.length - 5} more
                            </Badge>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      disabled={!can('role:update') || !manageable}
                      onClick={() => setEditing(role)}
                    >
                      {role.isSystem ? 'View permissions' : 'Edit role'}
                    </Button>

                    {can('role:delete') && !role.isSystem && manageable ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setPendingDelete(role)}
                        aria-label={`Delete ${role.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={ShieldCheck} title="No roles defined" description="Create your first custom role." />
      )}

      {editing !== undefined ? (
        <RoleFormDialog
          role={editing}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(undefined);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete role"
        description={
          (pendingDelete?.userCount ?? 0) > 0
            ? `${pendingDelete?.userCount} member(s) hold this role. They will be reassigned to “${fallbackRole?.name ?? 'the default role'}” and signed out of active sessions.`
            : 'This role is not assigned to anyone. Deleting it cannot be undone.'
        }
        confirmLabel="Delete role"
        destructive
        loading={deleteRole.isPending}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteRole.mutateAsync({ id: pendingDelete.id, reassignToRoleId: fallbackRole?.id });
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
