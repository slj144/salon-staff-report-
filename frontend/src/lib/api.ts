import type { AppSettings, AttendanceStatus, AttendanceValidation, AttendanceWeek, AttendanceWeekVersion, AuthenticatedUser, EmailDelivery, EmailPreview, PayrollReport, StaffInput, StaffMember } from '../types';

const API_URL = import.meta.env.PROD ? '/api/v1' : (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:3000/api/v1');

interface ApiErrorBody {
  code?: string;
  message?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('We could not reach the server. Check your connection and try again.', 0, 'NETWORK_ERROR');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
    if (response.status === 401 && path !== '/auth/login') {
      window.dispatchEvent(new Event('method:unauthenticated'));
    }
    throw new ApiError(body.message ?? 'Something went wrong. Please try again.', response.status, body.code);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    request<{ user: AuthenticatedUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  me: () => request<{ user: AuthenticatedUser }>('/auth/me'),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
};

export interface StaffFilters {
  search: string;
  status: 'active' | 'inactive' | 'all';
  paymentType: 'PAYE' | 'SELF_EMPLOYED' | 'all';
}

export const staffApi = {
  list: (filters: StaffFilters) => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    params.set('status', filters.status);
    params.set('paymentType', filters.paymentType);
    return request<{ staff: StaffMember[]; total: number }>(`/staff?${params.toString()}`);
  },
  create: (input: StaffInput) =>
    request<{ staffMember: StaffMember }>('/staff', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: StaffInput) =>
    request<{ staffMember: StaffMember }>(`/staff/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  deactivate: (id: string) =>
    request<{ staffMember: StaffMember }>(`/staff/${id}/deactivate`, { method: 'POST' }),
  reactivate: (id: string) =>
    request<{ staffMember: StaffMember }>(`/staff/${id}/reactivate`, { method: 'POST' }),
};

export const attendanceApi = {
  statuses: () => request<{ statuses: AttendanceStatus[] }>('/attendance-statuses'),
  ensureWeek: (weekEnding: string) =>
    request<{ week: AttendanceWeek; created: boolean }>('/attendance-weeks', {
      method: 'POST',
      body: JSON.stringify({ weekEnding }),
    }),
  updateEntry: (
    weekId: string,
    input: { weeklyStaffId: string; date: string; statusCode: string | null; comment?: string; lateMinutes?: number | null },
  ) => request<{ week: AttendanceWeek }>(`/attendance-weeks/${weekId}/entries`, { method: 'PUT', body: JSON.stringify(input) }),
  updateWeeklyComment: (weekId: string, weeklyStaffId: string, comment: string) =>
    request<{ week: AttendanceWeek }>(`/attendance-weeks/${weekId}/staff/${weeklyStaffId}/comment`, {
      method: 'PATCH',
      body: JSON.stringify({ comment }),
    }),
};

export const attendanceReviewApi = {
  validate: (weekId: string) => request<{ validation: AttendanceValidation; state: AttendanceWeek['state'] }>(`/attendance-weeks/${weekId}/validate`, { method: 'POST' }),
  markReady: (weekId: string) => request<{ week: AttendanceWeek; validation: AttendanceValidation }>(`/attendance-weeks/${weekId}/ready-for-review`, { method: 'POST' }),
  returnToDraft: (weekId: string) => request<{ week: AttendanceWeek }>(`/attendance-weeks/${weekId}/return-to-draft`, { method: 'POST' }),
  close: (weekId: string) => request<{ week: AttendanceWeek; validation: AttendanceValidation; versionNumber: number }>(`/attendance-weeks/${weekId}/close`, { method: 'POST' }),
  reopen: (weekId: string, reason: string) => request<{ week: AttendanceWeek }>(`/attendance-weeks/${weekId}/reopen`, { method: 'POST', body: JSON.stringify({ reason }) }),
  versions: (weekId: string) => request<{ versions: AttendanceWeekVersion[] }>(`/attendance-weeks/${weekId}/versions`),
};

export const reportsApi = {
  list: () => request<{ reports: PayrollReport[]; total: number }>('/reports'),
  generate: (weekId: string) => request<{ report: PayrollReport; created: boolean }>(`/attendance-weeks/${weekId}/reports`, { method: 'POST' }),
};

export const settingsApi = {
  get: () => request<{ settings: AppSettings }>('/settings'),
  update: (input: Pick<AppSettings, 'salonName' | 'accountantEmail' | 'defaultCcEmails' | 'emailSubjectTemplate' | 'emailBodyTemplate'>) => request<{ settings: AppSettings }>('/settings', { method: 'PATCH', body: JSON.stringify(input) }),
};

export const emailApi = {
  preview: (reportId: string) => request<{ preview: EmailPreview }>(`/reports/${reportId}/email-preview`),
  deliveries: (reportId: string) => request<{ deliveries: EmailDelivery[] }>(`/reports/${reportId}/deliveries`),
  send: (reportId: string, input: { clientRequestId: string; to: string; cc: string[]; subject: string; body: string }) => request<{ delivery: EmailDelivery; created: boolean }>(`/reports/${reportId}/send-email`, { method: 'POST', body: JSON.stringify(input) }),
};

export function reportDownloadUrl(reportId: string, format: 'pdf' | 'excel', inline = false): string {
  return `${API_URL}/reports/${reportId}/${format}${inline ? '?inline=true' : ''}`;
}
