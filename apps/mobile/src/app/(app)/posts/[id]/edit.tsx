import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { ErrorState, Header, LoadingState, Screen } from '@/components';
import { PostForm, type PostFormValues } from '@/features/posts/PostForm';
import { usePost, useUpdatePost } from '@/queries';

/**
 * `/posts/[id]/edit` — Edit Post: the post form for the post's type, pre-filled.
 *
 * The detail response has no contact number (CLAUDE.md rule), so the owner's own number is
 * fetched through reveal-contact, like anyone else's. It is not kept in the shared cache.
 */
export default function EditPost() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  const contact = useQuery({
    queryKey: ['posts', 'edit-contact', id],
    queryFn: () => api.posts.revealContact(id),
    gcTime: 0, // drop the number as soon as the form closes
    staleTime: Infinity, // and don't fetch it again while the form is open
    enabled: !!post.data?.isOwner,
  });
  const updatePost = useUpdatePost(id);

  const type = post.data?.type ?? 'FOUND';
  const header = (
    <Header
      title={type === 'FOUND' ? 'Edit Found Item' : 'Edit Lost Item'}
      onBack={() => router.back()}
    />
  );

  const error = post.error ?? contact.error;
  if (error) {
    return (
      <Screen header={header}>
        <ErrorState
          error={error}
          onRetry={() => {
            void post.refetch();
            void contact.refetch();
          }}
        />
      </Screen>
    );
  }
  // The API refuses edits by anyone else; this just avoids showing a form that can't be saved.
  if (post.data && !post.data.isOwner) {
    return (
      <Screen header={header}>
        <ErrorState message="You can only edit your own posts." />
      </Screen>
    );
  }
  if (!post.data || !contact.data) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }

  const p = post.data;
  const defaultValues: PostFormValues = {
    title: p.title,
    category: p.category,
    categoryOther: p.categoryOther ?? '',
    faculty: p.faculty ?? undefined,
    facultyOther: p.facultyOther ?? '',
    itemDate: p.itemDate,
    locationText: p.locationText,
    description: p.description,
    contactNumber: contact.data.contactNumber,
    photoUrls: p.photoUrls,
  };

  return (
    <Screen scroll header={header}>
      <PostForm
        type={p.type}
        defaultValues={defaultValues}
        submitLabel="Save Changes"
        onSubmit={async (input) => {
          await updatePost.mutateAsync(input);
          router.back();
        }}
      />
    </Screen>
  );
}
