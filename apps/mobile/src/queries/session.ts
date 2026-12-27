import type { Me, SignInCodeInput } from '@lostfind/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { createContext, useCallback, useContext } from 'react';
import { api, ApiError, type SignInChallenge } from '@/api';
import { queryKeys } from './keys';

/**
 * Who is using the app, worked out from two calls:
 *   1. `auth.getAccessToken()` — is anyone signed in?
 *   2. `me.get()` — who are they?
 *
 * The routes use it as a gate: signed out → Welcome, ready → the tabs. The role on `me` only
 * decides which screens are offered; the API still checks the role on every call.
 */
export type Session =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'error'; error: unknown; refetch: () => void }
  | { status: 'ready'; me: Me };

/** 401: the session has ended. 403: the API doesn't accept this account. Both need a new sign-in. */
const needsSignIn = (error: unknown) =>
  error instanceof ApiError && (error.status === 401 || error.status === 403);

/** GET /me, shared by every screen that needs the profile. Disabled while signed out. */
export function useMe(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.me.get(),
    enabled,
    retry: (count, error) => count < 1 && !needsSignIn(error),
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

  if (needsSignIn(me.error)) return { status: 'signedOut' };
  if (me.data) return { status: 'ready', me: me.data };
  if (me.isError) return { status: 'error', error: me.error, refetch: () => void me.refetch() };
  return { status: 'loading' };
}

/**
 * The signed-in user, provided by the (app) layout once the session is `ready`.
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
 * Finishes a sign-in with the emailed code, then refreshes the session so the gate on `/`
 * moves on to Home.
 */
export function useConfirmSignIn() {
  const queryClient = useQueryClient();
  return useCallback(
    async (challenge: SignInChallenge, input: SignInCodeInput) => {
      await api.auth.confirmSignIn(challenge, input);
      await queryClient.resetQueries({ queryKey: queryKeys.session });
      await queryClient.resetQueries({ queryKey: queryKeys.me });
    },
    [queryClient],
  );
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
