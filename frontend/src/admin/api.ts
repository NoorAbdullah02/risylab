import { useEffect, useState } from 'react';

export class AdminError extends Error {
  status: number;
  details?: string[];
  constructor(message: string, status: number, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const cookie = (name: string) =>
  document.cookie.split('; ').find((part) => part.startsWith(`${name}=`))?.split('=').slice(1).join('=') || '';

const TOKEN_KEY = 'risy_admin_token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY) || '';
export const setToken = (token: string | null) => {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
};

export async function adminApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = { ...(options.headers as Record<string, string> || {}) };
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  else if (!['GET', 'HEAD'].includes(method)) headers['x-csrf-token'] = cookie('risy_csrf');
  const response = await fetch(`/api/admin${path}`, { credentials: 'same-origin', ...options, headers });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new AdminError(payload?.error || 'Request failed.', response.status, payload?.details);
  return payload as T;
}

export function useAdminApi<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let alive = true;
    setLoading(true);
    setError(null);
    adminApi<T>(path)
      .then((result) => { if (alive) setData(result); })
      .catch((problem) => { if (alive) setError(problem.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [path, tick, ...deps]);

  return { data, loading, error, reload: () => setTick((value) => value + 1) };
}

export type Me = {
  id: string; email: string; name: string; role: string; permissions: string[];
  memberId: string | null; memberNo: string | null;
};

export async function loadMe(): Promise<Me | null> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const response = await fetch('/api/auth/me', { credentials: 'same-origin', headers });
  const payload = await response.json().catch(() => null);
  return payload?.user || null;
}

export async function login(email: string, password: string): Promise<Me> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new AdminError(payload?.error || 'Sign-in failed.', response.status);
  if (payload?.token) setToken(payload.token);
  return payload.user;
}

export async function logout() {
  setToken(null);
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'x-csrf-token': cookie('risy_csrf') },
  });
  return response.ok;
}

export const can = (me: Me | null, permission: string) =>
  !!me && (me.role === 'super_admin' || (me.permissions || []).includes(permission));
