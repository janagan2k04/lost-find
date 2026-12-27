import type { Role } from '@lostfind/shared';
import { useSyncExternalStore } from 'react';

/** Why Asgardeo refuses the next code, or null to let it through. */
export type MockSignInRefusal = 'INVALID_CODE' | 'ACCOUNT_LOCKED';

/**
 * Dev switcher for the mock API (shown at the bottom of the gallery).
 * Lets every state of every screen be reached without a backend.
 */
export type MockControls = {
  /** Which fixture user is signed in: a student or the admin. */
  role: Role;
  /** Whether a mock session exists (signing in and out changes it). */
  signedIn: boolean;
  /** Makes auth.confirmSignIn fail the way Asgardeo would. */
  signInRefusal: MockSignInRefusal | null;
  /** Every list returns no items. */
  forceEmpty: boolean;
  /** Every call fails with 500 SERVER_ERROR. */
  forceError: boolean;
  /** Every call fails with NETWORK, as if the phone were offline. */
  offline: boolean;
  /** Artificial latency range in ms; tests set both to 0. */
  latency: { min: number; max: number };
};

export const defaultControls: MockControls = {
  // Start as Rajkumar Janagan, the admin, who reaches every feature. Release APKs have no
  // gallery to switch roles. Tests pick their role through resetMock().
  role: 'ADMIN',
  signedIn: true, // start signed in so the gallery smoke test works straight away
  signInRefusal: null,
  forceEmpty: false,
  forceError: false,
  offline: false,
  latency: { min: 300, max: 800 },
};

let state: MockControls = { ...defaultControls };
const listeners = new Set<() => void>();

export const mockControls = {
  get: (): MockControls => state,
  set: (patch: Partial<MockControls>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  reset: () => {
    state = { ...defaultControls };
    listeners.forEach((l) => l());
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** React hook: re-renders when a control changes. */
export function useMockControls(): MockControls {
  return useSyncExternalStore(mockControls.subscribe, mockControls.get, mockControls.get);
}
