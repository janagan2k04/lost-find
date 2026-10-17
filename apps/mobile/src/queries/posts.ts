import type { CreatePostInput, PostListQuery, PostStatus, UpdatePostInput } from '@lostfind/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { api, type Page } from '@/api';
import { queryKeys } from './keys';

/**
 * Found and lost posts. Every write refreshes all post lists and details, so Home,
 * My Posts and the details screen always agree after a change.
 */

/** Flattens the pages of an infinite list into one array for FlatList. */
export function flattenPages<T>(data: InfiniteData<Page<T>> | undefined): T[] {
  return data?.pages.flatMap((p) => p.items) ?? [];
}

/** Home and My Posts: cursor-paginated list with the filters applied (infinite scroll). */
export function usePostList(query: Omit<PostListQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.posts.list(query),
    queryFn: ({ pageParam }) => api.posts.list({ ...query, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

/** Details screen. Never contains the contact number. */
export function usePost(id: string) {
  return useQuery({ queryKey: queryKeys.posts.detail(id), queryFn: () => api.posts.get(id) });
}

/** Refreshes every post list and detail. */
function useInvalidatePosts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
}

export function useCreatePost() {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: (input: CreatePostInput) => api.posts.create(input),
    onSuccess: invalidate,
  });
}

export function useUpdatePost(id: string) {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: (input: UpdatePostInput) => api.posts.update(id, input),
    onSuccess: invalidate,
  });
}

/** Mark as Returned (found posts) or Found (lost posts). Can't be undone. */
export function useSetPostStatus(id: string) {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: (status: PostStatus) => api.posts.setStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useDeletePost(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.posts.remove(id),
    onSuccess: async () => {
      // Drop the detail first, so the screen being left doesn't refetch a deleted post.
      queryClient.removeQueries({ queryKey: queryKeys.posts.detail(id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.lists });
    },
  });
}

/**
 * Reveal Contact. A mutation, not a query: each press is a logged, rate-limited
 * request, and the number is kept only in the screen's state, never in the shared cache.
 */
export function useRevealContact(id: string) {
  return useMutation({ mutationFn: () => api.posts.revealContact(id) });
}
