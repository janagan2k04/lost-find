import { LIMITS, type Page } from '@lostfind/shared';
import type { z } from 'zod';
import { ApiError } from '../types';
import { mockControls } from './controls';

/** Waits a random time in the configured latency range, so loading states are visible. */
export function delay(): Promise<void> {
  const { min, max } = mockControls.get().latency;
  const ms = min + Math.random() * (max - min);
  return ms <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms));
}

/** Applies the offline / error switches. Called at the start of every mock call. */
export function checkNetwork(): void {
  const { offline, forceError } = mockControls.get();
  if (offline) throw new ApiError(0, 'NETWORK', 'You are offline.');
  if (forceError) throw new ApiError(500, 'SERVER_ERROR', 'Something went wrong on the server.');
}

/** Cursor pagination over an in-memory array. The cursor is the next start index. */
export function paginate<T>(items: T[], cursor?: string): Page<T> {
  if (mockControls.get().forceEmpty) return { items: [], nextCursor: null };
  const start = cursor ? Number(cursor) : 0;
  const end = start + LIMITS.pageSize;
  return {
    items: items.slice(start, end),
    nextCursor: end < items.length ? String(end) : null,
  };
}

/**
 * Validates input with a shared zod schema, exactly as the API will.
 * Failures become 400 VALIDATION with one message per field path.
 */
export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_';
    fieldErrors[key] ??= issue.message;
  }
  throw new ApiError(400, 'VALIDATION', 'Please check the highlighted fields.', fieldErrors);
}

export const forbidden = (message = 'You do not have permission to do that.') =>
  new ApiError(403, 'FORBIDDEN', message);

export const notFound = (what = 'Item') => new ApiError(404, 'NOT_FOUND', `${what} not found.`);

/** Simple unique id for records created in the mock. */
let counter = 0;
export const newId = (prefix: string) => `${prefix}-new-${Date.now().toString(36)}-${++counter}`;

/** ISO timestamp for "now". */
export const nowIso = () => new Date().toISOString();
