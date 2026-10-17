import type { RegistrationListQuery, UserListQuery } from '@lostfind/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { queryKeys } from './keys';

/**
 * Admin screens. The server checks the role on every call; these hooks are
 * only offered to admins by the screens, which is navigation, not security.
 */

/** Pending Registrations list (infinite scroll). Each page also carries the total. */
export function useRegistrations(query: Omit<RegistrationListQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.registrationList(query),
    queryFn: ({ pageParam }) => api.admin.listRegistrations({ ...query, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

/** Count on the Pending Registrations row of the admin profile. */
export function usePendingCount(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.admin.registrationCount,
    queryFn: async () => (await api.admin.listRegistrations({})).total,
    enabled,
  });
}

/** Approve or reject; both refresh the list and the count. */
export function useRegistrationDecision() {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.registrations });
  const approve = useMutation({ mutationFn: (id: string) => api.admin.approve(id), onSuccess });
  const reject = useMutation({ mutationFn: (id: string) => api.admin.reject(id), onSuccess });
  return { approve, reject };
}

/** Manage Users list for one tab (Students or Faculty Admins), with search and faculty filter. */
export function useAdminUsers(query: Omit<UserListQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.userList(query),
    queryFn: ({ pageParam }) => api.admin.listUsers({ ...query, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

/** Promote a student or revoke a faculty admin; both tabs refresh, since the user moves between them. */
export function useRoleChange() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.users });
  const promote = useMutation({ mutationFn: (id: string) => api.admin.promote(id), onSuccess });
  const revoke = useMutation({ mutationFn: (id: string) => api.admin.revoke(id), onSuccess });
  return { promote, revoke };
}
