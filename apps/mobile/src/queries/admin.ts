import type { UserListQuery } from '@lostfind/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/api';
import { queryKeys } from './keys';

/**
 * The admin's Users list, with search and faculty filter. The server checks the role; the
 * screens only offer this to the admin, which is navigation, not security.
 */
export function useAdminUsers(query: Omit<UserListQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.userList(query),
    queryFn: ({ pageParam }) => api.admin.listUsers({ ...query, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}
