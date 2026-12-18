export interface ApiError extends Error {
  status: number;
  payload: unknown;
}

export function apiUrl(apiBase: string, path: string): string {
  return `${apiBase.replace(/\/$/, '')}${path}`;
}

export async function apiJson<T>(apiBase: string, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(apiBase, path), {
    ...init,
    credentials: 'include',
    headers: jsonHeaders(init),
  });
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => undefined);
    const error: ApiError = Object.assign(new Error('api'), { status: response.status, payload });
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function apiStatus(error: unknown): number | undefined {
  if (error && typeof error === 'object' && 'status' in error) return Number(error.status);
  return undefined;
}

function jsonHeaders(init?: RequestInit): HeadersInit | undefined {
  if (!init?.body) return init?.headers;
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return headers;
}
