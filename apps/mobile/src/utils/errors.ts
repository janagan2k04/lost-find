import { ApiError } from '@/api';

/**
 * Turns any error thrown by the API client into what the screens show.
 * Every screen uses these, so the same failure always reads the same way.
 */

/** True when the request failed because the phone has no connection. */
export function isOffline(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'NETWORK';
}

/** A short sentence for the user. Server-side messages are used where they are meant for users. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Something went wrong. Please try again.';
  switch (error.code) {
    case 'NETWORK':
      return "You're offline. Check your connection and try again.";
    case 'RATE_LIMITED':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'SERVER_ERROR':
    case 'NOT_IMPLEMENTED':
      return 'Something went wrong on our side. Please try again.';
    case 'UNAUTHENTICATED':
      return 'Your session has ended. Please sign in again.';
    default:
      // VALIDATION, FORBIDDEN, NOT_FOUND, CONFLICT, POST_CLOSED, …: the API writes these for users.
      return error.message;
  }
}

/**
 * Copies the API's per-field messages (400 VALIDATION, 409 CONFLICT) onto a react-hook-form form,
 * so a rule the server enforces shows under the right field. Returns true if any field matched.
 */
export function applyFieldErrors(
  error: unknown,
  setError: (name: never, error: { type: string; message: string }) => void,
  fields: readonly string[],
): boolean {
  if (!(error instanceof ApiError) || !error.fieldErrors) return false;
  let matched = false;
  for (const [path, message] of Object.entries(error.fieldErrors)) {
    if (!fields.includes(path)) continue;
    setError(path as never, { type: 'server', message });
    matched = true;
  }
  return matched;
}
