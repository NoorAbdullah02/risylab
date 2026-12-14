import { useEffect, useState } from 'react';

export class ApiError extends Error {
  details?: string[];
  status: number;
  constructor(message: string, status: number, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function csrfToken() {
  const match = document.cookie.split('; ').find((part) => part.startsWith('risy_csrf='));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : '';
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as Record<string, string> || {}) };
  // Signed-in visitors still use the public site; send the double-submit token so their posts pass.
  if (method !== 'GET' && method !== 'HEAD') {
    const token = csrfToken();
    if (token) headers['x-csrf-token'] = token;
  }
  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    headers,
    ...options,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(payload?.error || 'Something went wrong.', response.status, payload?.details);
  }
  return payload as T;
}

export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!path) return;
    let alive = true;
    setLoading(true);
    setError(null);
    api<T>(path)
      .then((result) => {
        if (alive) setData(result);
      })
      .catch((problem) => {
        if (alive) setError(problem.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [path]);

  return { data, loading, error };
}

export type ListResponse<T> = { data: T[]; pagination?: { page: number; total: number; pages: number } };
