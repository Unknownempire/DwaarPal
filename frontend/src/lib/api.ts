export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Session credentials live in memory only. AuthContext owns their lifecycle.
let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setApiSession(token: string | null, handler: (() => void) | null) {
  accessToken = token;
  onUnauthorized = handler;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const tokenAtStart = accessToken;
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (tokenAtStart) headers.set('Authorization', `Bearer ${tokenAtStart}`);

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...options, headers, credentials: 'omit' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      0,
      'Could not reach the server. Check your connection and whether the backend is running.',
    );
  }
  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && tokenAtStart && tokenAtStart === accessToken) onUnauthorized?.();
    const validation =
      response.status === 400 && payload && typeof payload === 'object' && !('message' in payload)
        ? Object.entries(payload)
            .filter(([, value]) => typeof value === 'string')
            .map(([field, value]) => `${field}: ${value}`)
            .join('; ')
        : '';
    const message =
      payload &&
      typeof payload === 'object' &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : validation
          ? validation
          : response.status === 403
            ? 'You do not have access to this resource.'
            : response.status === 401
              ? 'Your phone number or password was not accepted.'
              : `The request failed (${response.status}). Please try again.`;
    throw new ApiError(response.status, message);
  }
  return payload as T;
}

export function params(values: Record<string, string | number>) {
  return new URLSearchParams(
    Object.entries(values).map(([key, value]) => [key, String(value)]),
  ).toString();
}

export function registrationPath(registration: string) {
  return encodeURIComponent(registration.trim().toUpperCase());
}
