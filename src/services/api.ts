const getBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl !== 'http://localhost:8000/api') {
    return envUrl;
  }
  // If running on Vite development server ports, use the absolute URL to Django
  const devPorts = ['5173', '5174', '5175'];
  if (devPorts.includes(window.location.port)) {
    return 'http://localhost:8000/api';
  }
  // For production or any other port served by Django, use relative URL
  return '/api';
};

const BASE_URL = getBaseUrl();

// ---------- Token helpers ----------
export const getAccessToken = () => localStorage.getItem('access_token');
export const getRefreshToken = () => localStorage.getItem('refresh_token');
export const setTokens = (access: string, refresh: string) => {
  localStorage.setItem('access_token', access);
  localStorage.setItem('refresh_token', refresh);
};
export const clearTokens = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
  localStorage.removeItem('tenant');
};

// ---------- Fetch with auth ----------
async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const token = getAccessToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  if (res.status === 401 && retry) {
    // Try to refresh
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request<T>(endpoint, options, false);
    }
    clearTokens();
    window.location.reload();
    throw new Error('Session expired');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(body.detail || JSON.stringify(body));
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json();
  // Automatically unwrap Django REST Framework paginated responses
  if (data && typeof data === 'object' && 'results' in data && 'count' in data) {
    return data.results as T;
  }
  return data;
}

async function refreshAccessToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem('access_token', data.access);
    return true;
  } catch {
    return false;
  }
}

import type {
  Member, Share, Subscription, GroceryContribution,
  Loan, LoanRepayment, DashboardMetrics, MemberFinancialSummary,
  Tenant, AuditLog, LoanRegisterEntry, ShareOwnershipEntry, OutstandingDuesEntry,
} from '../types';

// ---------- API module ----------
export const api = {
  auth: {
    login: async (email: string, password: string) => {
      const res = await fetch(`${BASE_URL}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || 'Login failed');
      }
      return res.json() as Promise<{
        access: string;
        refresh: string;
        user: import('../types').User;
        tenant: Tenant | null;
      }>;
    },

    me: () => request<{ tenant: Tenant | null } & import('../types').User>('/auth/me/'),

    requestPasswordReset: async (email: string) => {
      const res = await fetch(`${BASE_URL}/auth/password-reset/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || 'Password reset request failed');
      }
      return res.json() as Promise<{ detail: string }>;
    },

    confirmPasswordReset: async (payload: { uidb64: string; token: string; password: string }) => {
      const res = await fetch(`${BASE_URL}/auth/password-reset/confirm/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || 'Password reset confirmation failed');
      }
      return res.json() as Promise<{ detail: string }>;
    },

    sendCredentials: async (email: string) => {
      const res = await fetch(`${BASE_URL}/auth/send-credentials/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || 'Request credentials failed');
      }
      return res.json() as Promise<{ detail: string }>;
    },
  },

  tenants: {
    getAll: () => request<Tenant[]>('/auth/tenants/'),
    getById: (id: string) => request<Tenant>(`/auth/tenants/${id}/`),
    create: (data: Partial<Tenant>) =>
      request<Tenant>('/auth/tenants/', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<Tenant>) =>
      request<Tenant>(`/auth/tenants/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<void>(`/auth/tenants/${id}/`, {
        method: 'DELETE',
      }),
  },

  members: {
    getAll: (tenantId?: string) => request<Member[]>(tenantId ? `/members/?tenant_id=${tenantId}` : '/members/'),
    getById: (id: string) => request<Member>(`/members/${id}/`),
    create: (data: Partial<Member>) =>
      request<Member>('/members/', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Member>) =>
      request<Member>(`/members/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/members/${id}/`, { method: 'DELETE' }),
    getLedger: (id: string) => request<import('../types').MemberLedger[]>(`/members/${id}/ledger/`),
  },

  shares: {
    getAll: (tenantId?: string) => request<Share[]>(tenantId ? `/shares/?tenant_id=${tenantId}` : '/shares/'),
    getByMember: (memberId: string) => request<Share[]>(`/shares/?member=${memberId}`),
    create: (data: Partial<Share>) =>
      request<Share>('/shares/', { method: 'POST', body: JSON.stringify(data) }),
  },

  subscriptions: {
    getAll: (tenantId?: string) => request<Subscription[]>(tenantId ? `/subscriptions/?tenant_id=${tenantId}` : '/subscriptions/'),
    getByMember: (memberId: string) =>
      request<Subscription[]>(`/subscriptions/?member=${memberId}`),
    create: (data: Partial<Subscription>) =>
      request<Subscription>('/subscriptions/', { method: 'POST', body: JSON.stringify(data) }),
  },

  grocery: {
    getAll: (tenantId?: string) => request<GroceryContribution[]>(tenantId ? `/grocery/?tenant_id=${tenantId}` : '/grocery/'),
    getByMember: (memberId: string) => request<GroceryContribution[]>(`/grocery/?member=${memberId}`),
    create: (data: Partial<GroceryContribution>) =>
      request<GroceryContribution>('/grocery/', { method: 'POST', body: JSON.stringify(data) }),
  },

  loans: {
    getAll: (tenantId?: string) => request<Loan[]>(tenantId ? `/loans/?tenant_id=${tenantId}` : '/loans/'),
    getById: (id: string) => request<Loan>(`/loans/${id}/`),
    getByMember: (memberId: string) => request<Loan[]>(`/loans/?member=${memberId}`),
    create: (data: Partial<Loan>) =>
      request<Loan>('/loans/', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Loan>) =>
      request<Loan>(`/loans/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
    approve: (id: string) =>
      request<Loan>(`/loans/${id}/approve/`, { method: 'POST' }),
    getRepayments: (id: string) =>
      request<LoanRepayment[]>(`/loans/${id}/repayments/`),
  },

  repayments: {
    getByLoan: (loanId: string) => request<LoanRepayment[]>(`/repayments/?loan=${loanId}`),
    create: (data: Partial<LoanRepayment>) =>
      request<LoanRepayment>('/repayments/', { method: 'POST', body: JSON.stringify(data) }),
  },

  dashboard: {
    getMetrics: (tenantId?: string) =>
      request<DashboardMetrics>(tenantId ? `/dashboard/metrics/?tenant_id=${tenantId}` : '/dashboard/metrics/'),
    getMemberSummaries: (tenantId?: string) =>
      request<MemberFinancialSummary[]>(tenantId ? `/dashboard/member-summaries/?tenant_id=${tenantId}` : '/dashboard/member-summaries/').then(
        (list) => list.map(item => ({ ...item, id: item.member_id }))
      ),
    getMemberSummary: (memberId: string) =>
      request<MemberFinancialSummary[]>('/dashboard/member-summaries/').then(
        (all) => all.find((s) => s.member_id === memberId) || null
      ).then(
        (item) => item ? { ...item, id: item.member_id } : null
      ),
  },

  reports: {
    getLoanRegister: (tenantId?: string) =>
      request<LoanRegisterEntry[]>(tenantId ? `/reports/loan-register/?tenant_id=${tenantId}` : '/reports/loan-register/'),
    getShareOwnership: (tenantId?: string) =>
      request<ShareOwnershipEntry[]>(tenantId ? `/reports/share-ownership/?tenant_id=${tenantId}` : '/reports/share-ownership/'),
    getOutstandingDues: (tenantId?: string) =>
      request<OutstandingDuesEntry[]>(tenantId ? `/reports/outstanding-dues/?tenant_id=${tenantId}` : '/reports/outstanding-dues/'),
  },

  auditLogs: {
    getAll: () => request<AuditLog[]>('/audit-logs/'),
    getFiltered: (params: Record<string, string>) => {
      const q = new URLSearchParams(params).toString();
      return request<AuditLog[]>(`/audit-logs/?${q}`);
    },
  },
};

// ---------- Business logic helpers ----------
export const calculateLoanDetails = (principal: number, interestRate: number) => {
  const interest = (principal * interestRate) / 100;
  const total = principal + interest;
  return { interest_amount: interest, total_repayable: total, outstanding_balance: total };
};

export const calculateMinimumDue = (principal: number, interest: number, policy: string): number => {
  if (policy.includes('30%')) return principal * 0.3 + interest;
  if (policy.includes('25%')) return principal * 0.25 + interest;
  return principal * 0.2 + interest;
};

export const calculateRiskRatio = (borrowed: number, paid: number): number => {
  if (paid === 0) return 999;
  return borrowed / paid;
};

export const getRiskLevel = (ratio: number): 'LOW' | 'MEDIUM' | 'HIGH' => {
  if (ratio === 0) return 'LOW';
  if (ratio < 2) return 'MEDIUM';
  return 'HIGH';
};
