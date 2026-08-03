/** Mirrors the backend's response envelope and DTOs. */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
  prevPage: number | null;
}

export interface ApiEnvelope<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
  requestId?: string;
  timestamp: string;
}

export interface PaginatedEnvelope<T> {
  success: true;
  message: string;
  data: T[];
  meta: PaginationMeta;
  requestId?: string;
  timestamp: string;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  code: string;
  errors?: Array<{ field: string; message: string }>;
  /** Structured context for codes that carry it, e.g. TENANT_SELECTION_REQUIRED. */
  details?: Record<string, unknown>;
  requestId?: string;
  timestamp: string;
}

// ── Domain ────────────────────────────────────────────────────────────────

export type UserStatus = 'pending' | 'active' | 'suspended' | 'deactivated';

export interface Role {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  level: number;
  permissions: string[];
  isSystem: boolean;
  isDefault: boolean;
  userCount?: number;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
  jobTitle: string | null;
  phone: string | null;
  status: UserStatus;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  role: Pick<Role, 'id' | 'key' | 'name' | 'level'> | null;
  lastLoginAt: string | null;
  createdAt: string;
  isDeleted: boolean;
}

export interface CurrentUser {
  id: string;
  tenantId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
  role: { id: string | null; key: string; name: string; level: number };
  permissions: string[];
  isSuperAdmin: boolean;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  sessionId: string;
}

export type SubscriptionStatus =
  'trialing' | 'active' | 'past_due' | 'grace' | 'canceled' | 'expired' | 'incomplete' | 'unpaid';

export interface TenantContext {
  id: string;
  name: string;
  slug: string;
  status: 'pending' | 'active' | 'suspended' | 'archived';
  subscriptionStatus: SubscriptionStatus;
  currentPeriodEnd: string | null;
  gracePeriodEnd: string | null;
  planKey: string | null;
  limits: {
    maxUsers: number;
    maxProjects: number;
    maxStorageBytes: number;
    maxApiCallsPerMonth: number;
  };
  features: Record<string, boolean>;
  settings: { timezone: string; locale: string; currency: string; enforceTwoFactor: boolean };
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: string;
  ownerId: string | null;
  branding: {
    logoUrl: string | null;
    faviconUrl: string | null;
    primaryColor: string;
    accentColor: string;
  };
  settings: {
    timezone: string;
    locale: string;
    dateFormat: string;
    currency: string;
    allowedEmailDomains: string[];
    enforceTwoFactor: boolean;
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireNumber: boolean;
      requireSymbol: boolean;
      expiresInDays: number | null;
    };
    sessionIdleTimeoutMinutes: number;
    notifications: { weeklyDigest: boolean; billingAlerts: boolean; securityAlerts: boolean };
  };
  customDomain: { hostname: string; verified: boolean; verifiedAt: string | null } | null;
  billing: {
    planId: string | null;
    subscriptionStatus: SubscriptionStatus;
    currentPeriodEnd: string | null;
    gracePeriodEnd: string | null;
    trialEndsAt: string | null;
    hasPaymentMethod: boolean;
  };
  usage: {
    users: number;
    projects: number;
    storageBytes: number;
    storageLabel: string;
    apiCallsThisPeriod: number;
  };
  createdAt: string;
}

export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived';
export type ProjectPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  ownerId: string;
  memberIds: string[];
  memberCount: number;
  tags: string[];
  progress: number;
  budget: number | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface Plan {
  id: string;
  key: string;
  name: string;
  description: string | null;
  prices: Array<{ interval: 'monthly' | 'yearly'; amount: number; currency: string; formatted: string }>;
  limits: TenantContext['limits'];
  features: string[];
  featureFlags: Record<string, boolean>;
  trialDays: number;
  isDefault: boolean;
  sortOrder: number;
}

export interface Subscription {
  id: string;
  planKey: string;
  interval: 'monthly' | 'yearly';
  status: SubscriptionStatus;
  quantity: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  trialEnd: string | null;
  gracePeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  couponCode: string | null;
  createdAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  currency: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  formatted: { subtotal: string; total: string; amountDue: string };
  lines: Array<{ description: string; quantity: number; unitAmount: number; amount: number }>;
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  issuedAt: string | null;
  paidAt: string | null;
  dueAt: string | null;
  createdAt: string;
}

export interface BillingOverview {
  summary: {
    id?: string;
    status: SubscriptionStatus;
    planKey: string | null;
    interval?: 'monthly' | 'yearly';
    hasAccess: boolean;
    currentPeriodEnd: string | null;
    gracePeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    daysUntilRenewal?: number | null;
  };
  subscription: Subscription | null;
  totals: { paid: number; outstanding: number; count: number; paidFormatted: string; outstandingFormatted: string };
  limits: TenantContext['limits'];
}

export interface FileRecord {
  id: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  sizeLabel: string;
  isPublic: boolean;
  url: string | null;
  uploadedBy: string;
  attachedTo: { type: string; id: string } | null;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'billing' | 'security' | 'system';
  title: string;
  body: string;
  actionUrl: string | null;
  actionLabel: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  resource: string;
  resourceId: string | null;
  description: string;
  actorId: string | null;
  actorName: string;
  createdAt: string;
}

export interface AuditEntry extends Omit<ActivityEntry, 'description' | 'actorName'> {
  status: 'success' | 'failure';
  actorEmail: string | null;
  changes: { before?: Record<string, unknown>; after?: Record<string, unknown> } | null;
  ip: string | null;
  requestId: string | null;
  metadata: Record<string, unknown>;
}

export interface DashboardOverview {
  users: { total: number; active: number; pending: number; growth: Array<{ period: string; count: number }> };
  projects: {
    total: number;
    overdue: number;
    completed: number;
    completionRate: number;
    byStatus: Array<{ status: string; count: number }>;
  };
  storage: {
    usedBytes: number;
    usedLabel: string;
    limitBytes: number;
    percentUsed: number | null;
    byType: Array<{ type: string; bytes: number; count: number }>;
  };
  revenue: {
    paid: number;
    outstanding: number;
    invoiceCount: number;
    byMonth: Array<{ period: string; revenue: number }>;
  };
  subscription: {
    status: string;
    planKey: string | null;
    renewsOn: string | null;
    daysUntilRenewal: number | null;
    cancelAtPeriodEnd: boolean;
  };
  seats: { used: number; limit: number; percentUsed: number | null };
  activity: Array<{ id: string; action: string; description: string; actorName: string; createdAt: string }>;
}

export interface UsageMetric {
  used: number;
  limit: number;
  unlimited: boolean;
  percentUsed: number | null;
  remaining: number | null;
  usedLabel?: string;
}

export interface UsageSummary {
  planKey: string | null;
  users: UsageMetric;
  projects: UsageMetric;
  storage: UsageMetric;
  breakdown: Array<{ type: string; bytes: number; count: number }>;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tenantId: string | null;
  ip?: string;
  userAgent?: string;
  rememberMe: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface LoginResponse {
  user: CurrentUser;
  tokens: { accessToken: string; expiresIn: number; tokenType: 'Bearer' };
}

export interface TwoFactorChallenge {
  twoFactorRequired: true;
  challengeToken: string;
  expiresInSeconds: number;
  methods: Array<'totp' | 'email'>;
}

export type LoginResult = LoginResponse | TwoFactorChallenge;

export function isTwoFactorChallenge(result: LoginResult): result is TwoFactorChallenge {
  return (result as TwoFactorChallenge).twoFactorRequired === true;
}

export interface PermissionGroup {
  group: string;
  label: string;
  permissions: string[];
}

export interface Membership {
  tenantId: string;
  name: string;
  slug: string;
}
