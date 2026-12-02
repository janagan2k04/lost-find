import type { PostListQuery, RegistrationListQuery, UserListQuery } from '@lostfind/shared';

/**
 * TanStack Query keys for every API call. Keys are nested, so invalidating a prefix
 * (e.g. `queryKeys.posts.all`) refreshes every list and detail under it.
 */
export const queryKeys = {
  /** Whether a token exists (signed in or not). */
  session: ['session'] as const,
  /** GET /me: profile, role and account status. */
  me: ['me'] as const,
  posts: {
    all: ['posts'] as const,
    lists: ['posts', 'list'] as const,
    list: (query: Omit<PostListQuery, 'cursor'>) => ['posts', 'list', query] as const,
    detail: (id: string) => ['posts', 'detail', id] as const,
  },
  notifications: ['notifications'] as const,
  /** The first step of a Forgot Password flow; each visit starts a fresh one. */
  passwordRecovery: ['password-recovery'] as const,
  admin: {
    all: ['admin'] as const,
    registrations: ['admin', 'registrations'] as const,
    registrationList: (query: Omit<RegistrationListQuery, 'cursor'>) =>
      ['admin', 'registrations', 'list', query] as const,
    registrationCount: ['admin', 'registrations', 'count'] as const,
    users: ['admin', 'users'] as const,
    userList: (query: Omit<UserListQuery, 'cursor'>) => ['admin', 'users', 'list', query] as const,
  },
};
