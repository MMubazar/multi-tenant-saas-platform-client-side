import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import type { ApiEnvelope, ApiErrorBody, PaginatedEnvelope } from '@/types/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';
const API_PREFIX = process.env.NEXT_PUBLIC_API_PREFIX ?? '/api/v1';

/**
 * Access tokens live in memory only.
 *
 * localStorage is readable by any injected script, which makes an XSS bug a
 * total account compromise. Keeping the access token in a module variable and
 * the refresh token in an httpOnly cookie means a page reload costs one silent
 * refresh call and an XSS bug cannot exfiltrate a long-lived credential.
 */
let accessToken: string | null = null;
let activeTenantId: string | null = null;

export const tokenStore = {
  get: () => accessToken,
  set: (token: string | null) => {
    accessToken = token;
  },
  clear: () => {
    accessToken = null;
  },
};

export const tenantStore = {
  get: () => activeTenantId,
  set: (tenantId: string | null) => {
    activeTenantId = tenantId;
    if (typeof window !== 'undefined') {
      // Only the tenant id is persisted — it is not a credential, and it lets a
      // reload land on the right workspace before /auth/me resolves.
      if (tenantId) window.localStorage.setItem('active-tenant', tenantId);
      else window.localStorage.removeItem('active-tenant');
    }
  },
  restore: () => {
    if (typeof window === 'undefined') return null;
    activeTenantId = window.localStorage.getItem('active-tenant');
    return activeTenantId;
  },
};

export class ApiClientError extends Error {
  readonly status: number;

  readonly code: string;

  readonly fieldErrors: Array<{ field: string; message: string }>;

  readonly requestId?: string;

  /** Structured context some errors carry — e.g. the tenant list on an ambiguous login. */
  readonly details?: Record<string, unknown>;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.message ?? 'Something went wrong. Please try again.');
    this.name = 'ApiClientError';
    this.status = status;
    this.code = body.code ?? 'UNKNOWN_ERROR';
    this.fieldErrors = body.errors ?? [];
    this.requestId = body.requestId;
    this.details = body.details;
  }

  /** Maps server field errors onto react-hook-form's setError signature. */
  get fieldErrorMap(): Record<string, string> {
    return Object.fromEntries(this.fieldErrors.map((error) => [error.field, error.message]));
  }

  get isValidation(): boolean {
    return this.status === 422 || this.code === 'VALIDATION_ERROR';
  }

  get isAuth(): boolean {
    return this.status === 401;
  }

  get isPlanLimit(): boolean {
    return this.code === 'PLAN_LIMIT_EXCEEDED' || this.status === 402;
  }

  /**
   * The address belongs to several organizations, so the server declined to
   * guess. `details.tenants` lists them for a picker.
   */
  get tenantChoices(): Array<{ tenantId: string; name: string; slug: string }> | null {
    if (this.code !== 'TENANT_SELECTION_REQUIRED') return null;
    const tenants = this.details?.tenants;
    return Array.isArray(tenants) ? (tenants as Array<{ tenantId: string; name: string; slug: string }>) : null;
  }
}

export const http: AxiosInstance = axios.create({
  baseURL: `${API_URL}${API_PREFIX}`,
  // Required so the httpOnly refresh cookie is sent with /auth/refresh.
  withCredentials: true,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  if (activeTenantId) config.headers['X-Tenant-Id'] = activeTenantId;
  return config;
});

/**
 * Silent refresh with request coalescing.
 *
 * When several requests 401 at once (a dashboard fires five in parallel), only
 * the first triggers a refresh; the rest await the same promise and then replay.
 * Without this you get a thundering herd of refresh calls, and because refresh
 * tokens rotate, all but one would be rejected as replays.
 */
let refreshPromise: Promise<string> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

async function refreshAccessToken(): Promise<string> {
  const response = await axios.post<ApiEnvelope<{ tokens: { accessToken: string } }>>(
    `${API_URL}${API_PREFIX}/auth/refresh`,
    {},
    { withCredentials: true },
  );

  const token = response.data.data.tokens.accessToken;
  tokenStore.set(token);
  return token;
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const status = error.response?.status ?? 0;
    const body = error.response?.data;

    const isRefreshCall = original?.url?.includes('/auth/refresh');
    const shouldRefresh = status === 401 && original && !original._retried && !isRefreshCall;

    if (shouldRefresh) {
      original._retried = true;

      try {
        refreshPromise =
          refreshPromise ??
          refreshAccessToken().finally(() => {
            refreshPromise = null;
          });

        const token = await refreshPromise;
        original.headers.Authorization = `Bearer ${token}`;
        return await http(original);
      } catch {
        tokenStore.clear();
        onSessionExpired?.();
        throw new ApiClientError(401, {
          message: 'Your session has expired. Please sign in again.',
          code: 'TOKEN_EXPIRED',
        });
      }
    }

    if (status === 401 && !isRefreshCall) {
      tokenStore.clear();
      onSessionExpired?.();
    }

    if (error.code === 'ECONNABORTED') {
      throw new ApiClientError(408, { message: 'The request timed out. Please try again.', code: 'TIMEOUT' });
    }
    if (!error.response) {
      throw new ApiClientError(0, {
        message: 'Cannot reach the server. Check your connection and try again.',
        code: 'NETWORK_ERROR',
      });
    }

    throw new ApiClientError(status, body ?? {});
  },
);

// ── Typed helpers ─────────────────────────────────────────────────────────

export const api = {
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await http.get<ApiEnvelope<T>>(url, config);
    return data.data;
  },

  /** Preserves `meta`, which list endpoints need for pagination. */
  async getPaginated<T>(url: string, config?: AxiosRequestConfig): Promise<PaginatedEnvelope<T>> {
    const { data } = await http.get<PaginatedEnvelope<T>>(url, config);
    return data;
  },

  async post<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await http.post<ApiEnvelope<T>>(url, body, config);
    return data.data;
  },

  async put<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await http.put<ApiEnvelope<T>>(url, body, config);
    return data.data;
  },

  async patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await http.patch<ApiEnvelope<T>>(url, body, config);
    return data.data;
  },

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await http.delete<ApiEnvelope<T>>(url, config);
    return data.data;
  },

  /** Triggers a browser download for CSV export endpoints. */
  async download(url: string, filename: string, config?: AxiosRequestConfig): Promise<void> {
    const response = await http.get(url, { ...config, responseType: 'blob' });

    const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(blobUrl);
  },

  async upload<T>(url: string, formData: FormData, onProgress?: (percent: number) => void): Promise<T> {
    const { data } = await http.post<ApiEnvelope<T>>(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
      },
    });
    return data.data;
  },
};

export { API_URL, API_PREFIX };
