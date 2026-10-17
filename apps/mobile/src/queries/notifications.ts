import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { queryKeys } from './keys';

/** The Notifications tab list. The tab bar reads the same cache for its unread dot. */
export function useNotifications(enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications,
    queryFn: ({ pageParam }) => api.notifications.list(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  });
}

/** True when the first page has an unread notification (the red dot on the bell). */
export function useHasUnread(): boolean {
  const { data } = useNotifications();
  return data?.pages[0]?.items.some((n) => n.readAt === null) ?? false;
}

/** Marks notifications as read once the user has seen them on the tab. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => api.notifications.markRead(ids),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}
