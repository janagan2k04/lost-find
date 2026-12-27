import type { PostListQuery, UserListQuery } from '@lostfind/shared';

/**
 * TanStack Query keys for every API call. Keys are nested, so invalidating a prefix
 * (e.g. `queryKeys.posts.all`) refreshes every list and detail under it.
 */
export const queryKeys = {
  /** Whether a token exists (signed in or not). */
  session: ['session'] as const,
  /** GET /me: profile and role. */
  me: ['me'] as const,
  posts: {
    all: ['posts'] as const,
    lists: ['posts', 'list'] as const,
    list: (query: Omit<PostListQuery, 'cursor'>) => ['posts', 'list', query] as const,
    detail: (id: string) => ['posts', 'detail', id] as const,
  },
  notifications: ['notifications'] as const,
  admin: {
    userList: (query: Omit<UserListQuery, 'cursor'>) => ['admin', 'users', 'list', query] as const,
  },
};
