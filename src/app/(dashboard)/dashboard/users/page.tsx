'use client';

import { useMemo, useState } from 'react';
import { Download, MoreHorizontal, Search, Trash2, UserPlus, Users as UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { DataPagination } from '@/components/data-pagination';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { UserFormDialog } from '@/components/dashboard/user-form-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDeleteUser, useResendInvite, useRoles, useUsers } from '@/hooks/use-api';
import { useEntranceSequence, useRowSequence } from '@/hooks/use-entrance';
import { api } from '@/lib/api-client';
import { cn, formatRelative, initials, toQueryString } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import type { User } from '@/types/api';

const STATUSES = ['active', 'pending', 'suspended', 'deactivated'] as const;

export default function UsersPage() {
  const { can, user: currentUser } = useAuth();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [roleId, setRoleId] = useState<string>('all');
  const [sort, setSort] = useState('-createdAt');

  const [editing, setEditing] = useState<User | null | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<User | null>(null);

  const params = useMemo(
    () => ({
      page,
      limit,
      sort,
      search: debouncedSearch || undefined,
      status: status === 'all' ? undefined : status,
      roleId: roleId === 'all' ? undefined : roleId,
    }),
    [page, limit, sort, debouncedSearch, status, roleId],
  );

  const { data, isLoading, isFetching } = useUsers(params);

  const scope = useEntranceSequence(!isLoading);
  const rowScope = useRowSequence(`${page}:${data?.data.length ?? 0}:${data?.data[0]?.id ?? ''}`);
  const { data: roles } = useRoles();
  const deleteUser = useDeleteUser();
  const resendInvite = useResendInvite();

  // Debounce keystrokes so typing does not fire a request per character.
  function onSearchChange(value: string) {
    setSearch(value);
    setPage(1);
    window.clearTimeout((onSearchChange as unknown as { timer?: number }).timer);
    (onSearchChange as unknown as { timer?: number }).timer = window.setTimeout(() => setDebouncedSearch(value), 350);
  }

  async function exportCsv() {
    try {
      await api.download(`/users/export${toQueryString(params)}`, `users-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success('Export downloaded.');
    } catch {
      toast.error('Export failed. Please try again.');
    }
  }

  const canCreate = can('user:create');
  const canUpdate = can('user:update');
  const canDelete = can('user:delete');

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Workspace"
        title="Team"
        description="Everyone with access to this workspace."
        actions={
          <>
            {can('user:export') ? (
              <Button variant="outline" onClick={() => void exportCsv()}>
                <Download />
                Export
              </Button>
            ) : null}
            {canCreate ? (
              <Button onClick={() => setEditing(null)}>
                <UserPlus />
                Invite member
              </Button>
            ) : null}
          </>
        }
      />

      <Card data-seq>
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search by name, email or job title…"
              className="pl-9"
              aria-label="Search team members"
            />
          </div>

          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((value) => (
                <SelectItem key={value} value={value} className="capitalize">
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={roleId}
            onValueChange={(value) => {
              setRoleId(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {roles?.data.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="-createdAt">Newest first</SelectItem>
              <SelectItem value="createdAt">Oldest first</SelectItem>
              <SelectItem value="firstName">Name A–Z</SelectItem>
              <SelectItem value="-lastLoginAt">Recently active</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : data?.data.length ? (
          <>
            <div ref={rowScope} className={cn('transition-opacity duration-200', isFetching && 'opacity-50')}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Last active</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            {member.avatarUrl ? <AvatarImage src={member.avatarUrl} alt="" /> : null}
                            <AvatarFallback>{initials(member.fullName)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {member.fullName}
                              {member.id === currentUser?.id ? (
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>
                              ) : null}
                            </p>
                            <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="text-sm">{member.role?.name ?? '—'}</span>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge value={member.status} />
                          {!member.emailVerified ? (
                            <span className="text-xs text-muted-foreground" title="Email not verified">
                              unverified
                            </span>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                        {member.lastLoginAt ? formatRelative(member.lastLoginAt) : 'Never'}
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Actions for ${member.fullName}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canUpdate ? (
                              <DropdownMenuItem onClick={() => setEditing(member)}>Edit member</DropdownMenuItem>
                            ) : null}
                            {member.status === 'pending' && can('user:invite') ? (
                              <DropdownMenuItem onClick={() => resendInvite.mutate(member.id)}>
                                Resend invitation
                              </DropdownMenuItem>
                            ) : null}
                            {canDelete && member.id !== currentUser?.id ? (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem destructive onClick={() => setPendingDelete(member)}>
                                  <Trash2 />
                                  Remove member
                                </DropdownMenuItem>
                              </>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <DataPagination
              meta={data.meta}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
            />
          </>
        ) : (
          <EmptyState
            icon={UsersIcon}
            title={debouncedSearch || status !== 'all' ? 'No members match those filters' : 'No team members yet'}
            description={
              debouncedSearch || status !== 'all'
                ? 'Try clearing your search or filters.'
                : 'Invite colleagues to collaborate in this workspace.'
            }
            action={
              canCreate && !debouncedSearch ? (
                <Button onClick={() => setEditing(null)}>
                  <UserPlus />
                  Invite your first member
                </Button>
              ) : null
            }
          />
        )}
      </Card>

      {editing !== undefined ? (
        <UserFormDialog
          user={editing}
          roles={roles?.data ?? []}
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
        title="Remove team member"
        description={`${pendingDelete?.fullName} will lose access immediately and all of their sessions will be revoked. Their historical activity is retained.`}
        confirmLabel="Remove member"
        destructive
        loading={deleteUser.isPending}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteUser.mutateAsync(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
