import {
  ACCOUNT_BLOCK_CODES,
  type AccountBlockCode,
  type Me,
  type SignInInput,
} from '@lostfind/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { createContext, useCallback, useContext } from 'react';
import { api, ApiError } from '@/api';
import { queryKeys } from './keys';

/**
 * Who is using the app, worked out from two calls:
 *   1. `auth.getAccessToken()` — is anyone signed in?
 *   2. `me.get()` — is their account approved?
 *
 * The routes use it as a gate: signed out → Welcome, blocked → the account-status screen,
 * ready → the tabs. The role on `me` only decides which screens are offered; the API still
 * checks the role on every call.
 */
export type Session =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'blocked'; code: AccountBlockCode; refetch: () => void }
  | { status: 'error'; error: unknown; refetch: () => void }
  | { status: 'ready'; me: Me };

/** True for the 403 codes GET /me uses for unapproved accounts. */
export function blockCode(error: unknown): AccountBlockCode | null {
  if (!(error instanceof ApiError)) return null;
  return (ACCOUNT_BLOCK_CODES as readonly string[]).includes(error.code)
    ? (error.code as AccountBlockCode)
    : null;
}

/** GET /me, shared by every screen that needs the profile. Disabled while signed out. */
export function useMe(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.me.get(),
    enabled,
    // A blocked account or an expired session won't fix itself on a retry.
    retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status === 403),
  });
}

export function useSession(): Session {
  const token = useQuery({
    queryKey: queryKeys.session,
    queryFn: () => api.auth.getAccessToken(),
    staleTime: Infinity,
  });
  const signedIn = !!token.data;
  const me = useMe(signedIn);

  if (token.isPending) return { status: 'loading' };
  if (!signedIn) return { status: 'signedOut' };

  // A block code wins even over cached data: the account may have been changed since.
  const code = blockCode(me.error);
  if (code) return { status: 'blocked', code, refetch: () => void me.refetch() };
  if (me.error instanceof ApiError && me.error.status === 401) return { status: 'signedOut' };
  if (me.data) return { status: 'ready', me: me.data };
  if (me.isError) return { status: 'error', error: me.error, refetch: () => void me.refetch() };
  return { status: 'loading' };
}

/**
 * The signed-in, approved user, provided by the (app) layout once the session is `ready`.
 * The layout stops rendering its screens as soon as the session changes, so screens under it
 * always get a user (even during sign-out, when the cache is cleared).
 */
export const CurrentUserContext = createContext<Me | null>(null);

/** The signed-in user. Only for screens under the (app) group. */
export function useCurrentUser(): Me {
  const me = useContext(CurrentUserContext);
  if (!me) throw new Error('useCurrentUser() used outside the signed-in screens.');
  return me;
}

/**
 * Sign in (mock: the user picked on the gallery switcher; http: Asgardeo checks the email
 * and password), then refresh the session so the gate on `/` moves on to the right screen.
 */
export function useSignIn() {
  const queryClient = useQueryClient();
  return useCallback(
    async (input: SignInInput) => {
      await api.auth.signIn(input);
      await queryClient.resetQueries({ queryKey: queryKeys.session });
      await queryClient.resetQueries({ queryKey: queryKeys.me });
    },
    [queryClient],
  );
}

/**
 * Starts a Forgot Password flow at Asgardeo. Never cached: a flow id is single-use and
 * expires, so leaving the screen and coming back starts again.
 */
export function usePasswordRecoveryStart() {
  return useQuery({
    queryKey: queryKeys.passwordRecovery,
    queryFn: () => api.auth.startPasswordRecovery(),
    gcTime: 0,
    staleTime: Infinity, // don't restart mid-flow when the app comes back to the foreground
    retry: false,
  });
}

/** Sign out, drop every cached response (they belong to the old user) and go to Welcome. */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    await api.auth.signOut();
    queryClient.clear();
    router.replace('/');
  }, [queryClient]);
}
