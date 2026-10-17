import type { PostType } from '@lostfind/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { Header, Screen } from '@/components';
import { PostForm } from '@/features/posts/PostForm';
import { useCreatePost } from '@/queries';

/**
 * `/posts/new?type=found|lost` — Post Found Item and
 * Post Lost Item. Opened by the "+" on My Posts.
 * On success the new post's details screen replaces the form.
 */
export default function NewPost() {
  const params = useLocalSearchParams<{ type?: string }>();
  const type: PostType = params.type === 'lost' ? 'LOST' : 'FOUND';
  const createPost = useCreatePost();
  const title = type === 'FOUND' ? 'Post Found Item' : 'Post Lost Item';

  return (
    <Screen scroll header={<Header title={title} onBack={() => router.back()} />}>
      <PostForm
        type={type}
        submitLabel={title}
        onSubmit={async (input) => {
          const post = await createPost.mutateAsync(input);
          router.replace(`/posts/${post.id}`);
        }}
      />
    </Screen>
  );
}
