import type { Role } from '@lostfind/shared';
import { useSyncExternalStore } from 'react';

/**
 * Dev switcher for the mock API (shown at the bottom of the gallery).
 * Lets every state of every screen be reached without a backend.
 */
export type MockAccountState = 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED' | 'NOT_REGISTERED';

/** Why Asgardeo refuses the next sign-in, or null to let it through. */
export type MockSignInRefusal = 'INVALID_CREDENTIALS' | 'EMAIL_NOT_VERIFIED' | 'ACCOUNT_LOCKED';

export type MockControls = {
  /** Which fixture user is signed in: a student, the UCSC faculty admin, or the super admin. */
  role: Role;
  /** What GET /me reports after sign-in. Anything but APPROVED blocks the other calls. */
  accountState: MockAccountState;
  /** Whether a mock session exists (auth.signIn / auth.signOut change it). */
  signedIn: boolean;
  /** Makes auth.signIn fail the way Asgardeo would. */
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
  // Start as Rajkumar Janagan, the super admin (also the UCSC faculty admin). Release APKs
  // have no gallery to switch roles, and this role reaches student, faculty admin and
  // super admin features. Tests pick their role through resetMock().
  role: 'SUPER_ADMIN',
  accountState: 'APPROVED',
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
