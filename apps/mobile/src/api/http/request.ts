import { apiErrorSchema } from '@lostfind/shared';
import type { z } from 'zod';
import { ApiError } from '../types';
import { httpConfig } from './config';
import { getAccessToken } from './session';

/** Neon may take a few seconds to wake up, so the timeout is generous. */
const TIMEOUT_MS = 20_000;

type QueryValue = string | number | boolean | readonly string[] | undefined | null;

export interface RequestOptions<S extends z.ZodType> {
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Shared zod schema the response must match. Omit for empty (204) responses. */
  schema?: S;
  /** Send the access token. Only /auth/* routes are called without one. */
  auth?: boolean;
}

/** Arrays become repeated keys (`category=Wallet&category=Phone`); empty values are left out. */
export function toQueryString(query: Record<string, QueryValue> = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.append(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

async function send(
  method: string,
  url: string,
  body: unknown,
  token: string | null,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    // No connection, DNS failure or timeout: the screens show their offline state.
    throw new ApiError(0, 'NETWORK', 'You are offline.');
  } finally {
    clearTimeout(timer);
  }
}

/** Turns a non-2xx response into the ApiError the screens expect. */
async function toApiError(res: Response): Promise<ApiError> {
  const parsed = apiErrorSchema.safeParse(await res.json().catch(() => null));
  if (parsed.success) {
    const { code, message, fieldErrors } = parsed.data;
    return new ApiError(res.status, code, message, fieldErrors);
  }
  // Not our API's error shape, e.g. a Vercel error page.
  const code =
    res.status === 429 ? 'RATE_LIMITED' : res.status === 401 ? 'UNAUTHENTICATED' : 'SERVER_ERROR';
  return new ApiError(res.status, code, 'Something went wrong on the server.');
}

/**
 * One call to our API. Adds the access token, and when the API rejects it (401) refreshes it
 * once and retries, since it may have expired in flight. Responses are checked against the
 * shared schema, so a contract mismatch shows up here and not as a broken screen.
 */
export async function request<S extends z.ZodType = z.ZodVoid>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  { body, query, schema, auth = true }: RequestOptions<S> = {},
): Promise<z.output<S>> {
  const url = `${httpConfig('apiUrl')}${path}${toQueryString(query)}`;

  let token = auth ? await getAccessToken() : null;
  if (auth && !token) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');

  let res = await send(method, url, body, token);
  if (res.status === 401 && auth) {
    token = await getAccessToken({ force: true });
    if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');
    res = await send(method, url, body, token);
  }

  if (!res.ok) throw await toApiError(res);
  if (!schema || res.status === 204) return undefined as z.output<S>;

  const result = schema.safeParse(await res.json().catch(() => undefined));
  if (!result.success) {
    if (__DEV__) console.warn(`Unexpected response from ${method} ${path}`, result.error.issues);
    throw new ApiError(500, 'SERVER_ERROR', 'Unexpected response from the server.');
  }
  return result.data;
}
