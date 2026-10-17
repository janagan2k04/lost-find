import type { Role } from '@lostfind/shared';
import { ApiError } from '../types';
import { mockControls } from './controls';
import { resetDb } from './db';

/** Fresh data, no latency, signed in as the given role and approved. Call in beforeEach. */
export function resetMock(role: Role = 'STUDENT'): void {
  resetDb();
  mockControls.reset();
  mockControls.set({ role, latency: { min: 0, max: 0 } });
}

/** Awaits a call that should fail and returns the ApiError, so tests can check status and code. */
export async function expectApiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('Expected the call to fail with an ApiError, but it succeeded.');
}
