'use client';

import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { toQueryString } from '@/lib/utils';
import type {
  ActivityEntry,
  AuditEntry,
  BillingOverview,
  DashboardOverview,
  FileRecord,
  Invoice,
  Notification,
  PaginatedEnvelope,
  PermissionGroup,
  Plan,
  Project,
  Role,
  SessionRecord,
  Tenant,
  UsageSummary,
  User,
} from '@/types/api';

/**
 * Query keys are structured `[resource, scope, params]` so a mutation can
 * invalidate a whole resource with one prefix rather than enumerating every
 * filter combination currently in the cache.
 */
export const queryKeys = {
  dashboard: (range: string) => ['dashboard', range] as const,
  usage: () => ['usage'] as const,
  tenant: () => ['tenant'] as const,
  users: (params: unknown) => ['users', 'list', params] as const,
  user: (id: string) => ['users', 'detail', id] as const,
  roles: () => ['roles', 'list'] as const,
  rolesWithCounts: () => ['roles', 'with-counts'] as const,
  permissions: () => ['roles', 'permissions'] as const,
  projects: (params: unknown) => ['projects', 'list', params] as const,
  project: (id: string) => ['projects', 'detail', id] as const,
  projectStats: () => ['projects', 'statistics'] as const,
  plans: () => ['plans'] as const,
  billing: () => ['billing'] as const,
  invoices: (params: unknown) => ['invoices', params] as const,
  files: (params: unknown) => ['files', params] as const,
  notifications: (params: unknown) => ['notifications', 'list', params] as const,
  unreadCount: () => ['notifications', 'unread-count'] as const,
  activity: (params: unknown) => ['activity', params] as const,
  auditLogs: (params: unknown) => ['audit-logs', params] as const,
  sessions: () => ['sessions'] as const,
};

export interface ListParams {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  [key: string]: unknown;
}

// ── Dashboard ─────────────────────────────────────────────────────────────

export function useDashboard(range: '7d' | '30d' | '12m' = '12m') {
  return useQuery({
    queryKey: queryKeys.dashboard(range),
    queryFn: () => api.get<DashboardOverview>(`/dashboard?range=${range}`),
  });
}

export function useUsage() {
  return useQuery({ queryKey: queryKeys.usage(), queryFn: () => api.get<UsageSummary>('/dashboard/usage') });
}

// ── Tenant ────────────────────────────────────────────────────────────────

export function useTenant() {
  return useQuery({ queryKey: queryKeys.tenant(), queryFn: () => api.get<Tenant>('/tenant') });
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<Tenant>) => api.patch<Tenant>('/tenant', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tenant() });
      toast.success('Organization updated.');
    },
  });
}

export function useUpdateTenantSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.patch<Tenant>('/tenant/settings', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tenant() });
      toast.success('Settings saved.');
    },
  });
}

export function useUpdateBranding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.patch<Tenant>('/tenant/branding', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tenant() });
      toast.success('Branding updated.');
    },
  });
}

// ── Users ─────────────────────────────────────────────────────────────────

export function useUsers(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: () => api.getPaginated<User>(`/users${toQueryString(params)}`),
    // Keeps the previous page visible while the next one loads, so the table
    // does not collapse to a spinner on every pagination click.
    placeholderData: keepPreviousData,
  });
}

export function useUser(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.user(id),
    queryFn: () => api.get<User>(`/users/${id}`),
    enabled: enabled && Boolean(id),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post<User>('/users', payload),
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.usage() });
      toast.success(`${user.fullName} has been added.`);
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Record<string, unknown>) =>
      api.patch<User>(`/users/${id}`, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User updated.');
    },
  });
}

export function useChangeUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, roleId }: { id: string; roleId: string }) => api.patch<User>(`/users/${id}/role`, { roleId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Role updated. The user will be signed out of existing sessions.');
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.usage() });
      toast.success('User removed.');
    },
  });
}

export function useResendInvite() {
  return useMutation({
    mutationFn: (id: string) => api.post(`/users/${id}/resend-invite`),
    onSuccess: () => toast.success('Invitation resent.'),
  });
}

// ── Roles ─────────────────────────────────────────────────────────────────

export function useRoles() {
  return useQuery({
    queryKey: queryKeys.roles(),
    queryFn: () => api.getPaginated<Role>('/roles?limit=100&sort=level'),
  });
}

export function useRolesWithCounts() {
  return useQuery({ queryKey: queryKeys.rolesWithCounts(), queryFn: () => api.get<Role[]>('/roles/with-counts') });
}

export function usePermissionCatalogue() {
  return useQuery({
    queryKey: queryKeys.permissions(),
    queryFn: () => api.get<PermissionGroup[]>('/roles/permissions'),
    // The catalogue is compile-time constant on the server.
    staleTime: Infinity,
  });
}

export function useSaveRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }: { id?: string } & Record<string, unknown>) =>
      id ? api.patch<Role>(`/roles/${id}`, payload) : api.post<Role>('/roles', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Role saved.');
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reassignToRoleId }: { id: string; reassignToRoleId?: string }) =>
      api.delete(`/roles/${id}`, { data: { reassignToRoleId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['roles'] });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Role deleted.');
    },
  });
}

// ── Projects ──────────────────────────────────────────────────────────────

export function useProjects(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.projects(params),
    queryFn: () => api.getPaginated<Project>(`/projects${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useProjectStats() {
  return useQuery({
    queryKey: queryKeys.projectStats(),
    queryFn: () =>
      api.get<{
        total: number;
        overdue: number;
        completed: number;
        completionRate: number;
        byStatus: Array<{ status: string; count: number }>;
      }>('/projects/statistics'),
  });
}

export function useSaveProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }: { id?: string } & Record<string, unknown>) =>
      id ? api.patch<Project>(`/projects/${id}`, payload) : api.post<Project>('/projects', payload),
    onSuccess: (project, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.usage() });
      toast.success(variables.id ? 'Project updated.' : `“${project.name}” created.`);
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.usage() });
      toast.success('Project deleted.');
    },
  });
}

// ── Billing ───────────────────────────────────────────────────────────────

export function usePlans() {
  return useQuery({ queryKey: queryKeys.plans(), queryFn: () => api.get<Plan[]>('/plans'), staleTime: 5 * 60_000 });
}

export function useBilling() {
  return useQuery({ queryKey: queryKeys.billing(), queryFn: () => api.get<BillingOverview>('/billing') });
}

export function useInvoices(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.invoices(params),
    queryFn: () => api.getPaginated<Invoice>(`/invoices${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useCheckout() {
  return useMutation({
    mutationFn: (payload: { planKey: string; interval: 'monthly' | 'yearly'; couponCode?: string }) =>
      api.post<{ url: string; sessionId: string }>('/billing/checkout', payload),
    // Stripe Checkout is a full redirect, not a modal — hand the tab over.
    onSuccess: ({ url }) => {
      window.location.href = url;
    },
  });
}

export function useBillingPortal() {
  return useMutation({
    mutationFn: () => api.post<{ url: string }>('/billing/portal', { returnUrl: window.location.href }),
    onSuccess: ({ url }) => {
      window.location.href = url;
    },
  });
}

export function useCancelSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (immediately: boolean) => api.post('/billing/cancel', { immediately }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing() });
      toast.success('Subscription scheduled for cancellation.');
    },
  });
}

export function useResumeSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.post('/billing/resume'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing() });
      toast.success('Subscription resumed.');
    },
  });
}

// ── Files ─────────────────────────────────────────────────────────────────

export function useFiles(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.files(params),
    queryFn: () => api.getPaginated<FileRecord>(`/files${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: (percent: number) => void }) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.upload<FileRecord>('/files', formData, onProgress);
    },
    onSuccess: (file) => {
      void queryClient.invalidateQueries({ queryKey: ['files'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.usage() });
      toast.success(`${file.originalName} uploaded.`);
    },
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/files/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['files'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.usage() });
      toast.success('File deleted.');
    },
  });
}

// ── Notifications ─────────────────────────────────────────────────────────

export function useNotifications(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: () => api.getPaginated<Notification>(`/notifications${toQueryString(params)}`),
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: queryKeys.unreadCount(),
    queryFn: () => api.get<{ count: number }>('/notifications/unread-count'),
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.post<{ updated: number }>('/notifications/read-all'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

// ── Activity & audit ──────────────────────────────────────────────────────

export function useActivity(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.activity(params),
    queryFn: () => api.getPaginated<ActivityEntry>(`/activity${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useAuditLogs(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.auditLogs(params),
    queryFn: () => api.getPaginated<AuditEntry>(`/audit-logs${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

// ── Sessions ──────────────────────────────────────────────────────────────

export function useSessions() {
  return useQuery({ queryKey: queryKeys.sessions(), queryFn: () => api.get<SessionRecord[]>('/auth/sessions') });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => api.delete(`/auth/sessions/${sessionId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions() });
      toast.success('Session revoked.');
    },
  });
}

export type { PaginatedEnvelope };
