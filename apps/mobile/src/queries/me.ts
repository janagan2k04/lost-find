import type { UpdateMeInput } from '@lostfind/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { queryKeys } from './keys';

/**
 * PATCH /me: full name, gender, photo and the push preference (Edit Profile, Settings).
 * The response replaces the cached profile, so Profile shows the change straight away.
 */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMeInput) => api.me.update(input),
    onSuccess: (me) => queryClient.setQueryData(queryKeys.me, me),
  });
}
