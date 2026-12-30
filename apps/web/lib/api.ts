export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ data?: T; message?: string; error?: { code: string; message: string; details?: unknown } }> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(API_BASE_URL + path, {
    ...options,
    credentials: 'include',
    headers,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? 'Something went wrong. Please try again.');
  }
  return payload;
}
