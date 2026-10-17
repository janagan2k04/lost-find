import { PostBrowser } from '@/features/posts/PostBrowser';

/**
 * My Posts tab — the signed-in user's own posts.
 * The floating "+" opens Post Found Item or Post Lost Item.
 */
export default function MyPostsTab() {
  return <PostBrowser mine />;
}
