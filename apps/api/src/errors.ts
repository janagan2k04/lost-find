import type { ApiErrorBody, ErrorCode } from '@lostfind/shared';
import type { z } from 'zod';

/**
 * An error that becomes a JSON error response: `{ code, message, fieldErrors? }`.
 * Route handlers throw these; the error handler turns them into the response, so every
 * failure has the same shape the app's client expects.
 */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'HttpError';
  }

  toBody(): ApiErrorBody {
    return this.fieldErrors
      ? { code: this.code, message: this.message, fieldErrors: this.fieldErrors }
      : { code: this.code, message: this.message };
  }
}

export const unauthenticated = (message = 'Please sign in.') =>
  new HttpError(401, 'UNAUTHENTICATED', message);

export const forbidden = (message = 'You do not have permission to do that.') =>
  new HttpError(403, 'FORBIDDEN', message);

export const notFound = (what = 'Item') => new HttpError(404, 'NOT_FOUND', `${what} not found.`);

/**
 * Turns a zod failure into 400 VALIDATION with one message per field path
 * ("photoUrls.0", "confirmPassword"), so the app can show each under its field.
 */
export function validationError(error: z.ZodError): HttpError {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    fieldErrors[key] ??= issue.message;
  }
  return new HttpError(400, 'VALIDATION', 'Please check the highlighted fields.', fieldErrors);
}
