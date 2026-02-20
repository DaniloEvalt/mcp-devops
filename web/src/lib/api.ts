const API_BASE = '/api/admin';

function getToken(): string | null {
  return localStorage.getItem('admin_token');
}

export function setToken(token: string): void {
  localStorage.setItem('admin_token', token);
}

export function clearToken(): void {
  localStorage.removeItem('admin_token');
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    clearToken();
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export async function validateToken(): Promise<boolean> {
  try {
    await request('/auth/validate', { method: 'POST' });
    return true;
  } catch {
    return false;
  }
}

// Users
export interface User {
  id: string;
  name: string;
  token: string;
  active: number;
  created_at: string;
  updated_at: string;
}

export const getUsers = () => request<User[]>('/users');
export const createUser = (name: string) => request<User>('/users', { method: 'POST', body: JSON.stringify({ name }) });
export const updateUser = (id: string, data: { name?: string; active?: boolean }) =>
  request<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteUser = (id: string) => request<{ success: boolean }>(`/users/${id}`, { method: 'DELETE' });
export const regenerateToken = (id: string) => request<User>(`/users/${id}/regenerate-token`, { method: 'POST' });

// Audit
export interface AuditLog {
  id: number;
  user_id: string;
  user_name: string;
  tool_name: string;
  host_id: string | null;
  command: string | null;
  params: string | null;
  result: string;
  blocked: number;
  created_at: string;
}

export interface PaginatedAudit {
  data: AuditLog[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const getAuditLogs = (params?: Record<string, string>) => {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return request<PaginatedAudit>(`/audit${query}`);
};

// Rules
export interface BlockedRule {
  id: number;
  pattern: string;
  description: string | null;
  match_type: string;
  active: number;
  created_at: string;
}

export const getRules = () => request<BlockedRule[]>('/rules');
export const createRule = (data: { pattern: string; description?: string; match_type: string }) =>
  request<BlockedRule>('/rules', { method: 'POST', body: JSON.stringify(data) });
export const updateRule = (id: number, data: Partial<{ pattern: string; description: string; match_type: string; active: boolean }>) =>
  request<BlockedRule>(`/rules/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteRule = (id: number) => request<{ success: boolean }>(`/rules/${id}`, { method: 'DELETE' });

// Hosts
export interface Host {
  id: string;
  host: string;
  port: number;
}

export const getHosts = () => request<Host[]>('/hosts');

// Stats
export interface Stats {
  totalUsers: number;
  totalHosts: number;
  totalRules: number;
  totalExecs: number;
  blockedExecs: number;
  recentLogs: AuditLog[];
  execsByDay: { day: string; count: number }[];
}

export const getStats = () => request<Stats>('/stats');
