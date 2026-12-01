import { config } from '@/config';
import type { ApiResponse } from './schemas';
import { getToken, clearSession } from './auth';
import { uuid } from './date-utils';

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
    public requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export { ApiError };

async function request<T>(
  method: string,
  path: string,
  options: {
    body?: unknown;
    auth?: boolean;
    retries?: number;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const { body, auth = true, retries = 0, signal } = options;
  const url = `${config.apiBaseUrl}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = getToken();
    if (!token) {
      clearSession();
      throw new ApiError(401, 'UNAUTHENTICATED', 'Not logged in');
    }
    headers['Authorization'] = `Bearer ${token}`;
  }

  let lastError: Error | null = null;
  const maxAttempts = method === 'GET' ? retries + 1 : 1; // Never auto-retry POSTs (except idempotent ones handled by callers)

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      // Exponential backoff: 1s, 2s
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }

    try {
      const res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal,
      });

      const json = (await res.json()) as ApiResponse<T>;

      if (!res.ok || !json.ok) {
        if (res.status === 401) {
          clearSession();
          window.dispatchEvent(new CustomEvent('auth:expired'));
        }
        throw new ApiError(
          res.status,
          json.error?.code || 'UNKNOWN_ERROR',
          json.error?.message || 'Something went wrong',
          json.error?.fields,
          json.request_id,
        );
      }

      return json.data as T;
    } catch (err) {
      if (err instanceof ApiError) {
        // Don't retry client errors (4xx)
        if (err.status >= 400 && err.status < 500) throw err;
      }
      lastError = err as Error;
      if (attempt === maxAttempts - 1) throw lastError;
    }
  }

  throw lastError!;
}

// ============================================================
// API methods
// ============================================================

export const api = {
  // Auth
  login: (user_id: string, pin: string) =>
    request<{ token: string; role: string; name: string; expires_at: number }>(
      'POST',
      '/auth/login',
      { body: { user_id, pin }, auth: false },
    ),

  // Members
  getMembers: (signal?: AbortSignal) =>
    request<import('./schemas').Member[]>('GET', '/members', { retries: 2, signal }),

  getMember: (id: string, signal?: AbortSignal) =>
    request<import('./schemas').Member>('GET', `/members/one?id=${encodeURIComponent(id)}`, { retries: 2, signal }),

  createMember: (data: import('./schemas').CreateMemberInput) =>
    request<import('./schemas').Member>('POST', '/members', { body: data }),

  updateMember: (data: import('./schemas').UpdateMemberInput) =>
    request<import('./schemas').Member>('POST', '/members/update', { body: data }),

  // Payments
  recordPayment: (data: import('./schemas').RecordPaymentInput) => {
    // Client generates idempotent payment_ref
    const payload = { ...data, payment_ref: data.payment_ref || `manual-${uuid()}` };
    return request<import('./schemas').PaymentResponse>('POST', '/payments', { body: payload });
  },

  // Renewals
  getRenewals: (days = 7, signal?: AbortSignal) =>
    request<import('./schemas').Member[]>('GET', `/renewals?days=${days}`, { retries: 2, signal }),

  // Reports (owner only)
  getReportSummary: (signal?: AbortSignal) =>
    request<import('./schemas').DashboardSummary>('GET', '/report/summary', { retries: 2, signal }),

  // Consent
  updateConsent: (member_id: string, consent_whatsapp: boolean) =>
    request<{ ok: true }>('POST', '/members/consent', { body: { member_id, consent_whatsapp } }),

  // Payments for a member (extracted from member profile)
  getMemberPayments: (memberId: string, signal?: AbortSignal) =>
    request<import('./schemas').Payment[]>('GET', `/members/one?id=${encodeURIComponent(memberId)}&include=payments`, { retries: 2, signal }),
};
