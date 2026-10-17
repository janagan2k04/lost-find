import { CLOSED_STATUS, type PostDetail } from '@lostfind/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { ApiError } from '@/api';
import {
  AppText,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DetailRows,
  EmptyState,
  ErrorState,
  Header,
  InfoBox,
  LoadingState,
  PhotoCarousel,
  Screen,
} from '@/components';
import { useDeletePost, usePost, useRevealContact, useSetPostStatus } from '@/queries';
import { colors, sizes, spacing } from '@/theme';
import { errorMessage } from '@/utils/errors';
import { categoryLabel, facultyLabel, formatDate } from '@/utils/format';

/**
 * `/posts/[id]` — the four item details screens:
 *   someone else's found / lost post → Reveal Contact
 *   my own found / lost post → Mark as Returned / Found,
 *   Edit Post, Delete Post
 * The detail response never has the contact number; only Reveal Contact fetches it.
 */
export default function PostDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);

  const title = post.data
    ? `${post.data.isOwner ? 'My ' : ''}${post.data.type === 'FOUND' ? 'Found' : 'Lost'} Item Details`
    : 'Item Details';
  const header = <Header title={title} onBack={() => router.back()} />;

  if (post.isPending) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (post.isError) {
    const gone = post.error instanceof ApiError && post.error.code === 'NOT_FOUND';
    return (
      <Screen header={header}>
        {gone ? (
          <EmptyState
            icon="file-text"
            title="Post not available"
            message="This post was deleted by its owner."
            action={{ label: 'Go back', onPress: () => router.back() }}
          />
        ) : (
          <ErrorState error={post.error} onRetry={() => void post.refetch()} />
        )}
      </Screen>
    );
  }

  const p = post.data;
  return (
    <Screen
      variant="list"
      scroll
      header={header}
      footer={p.isOwner ? <OwnerActions post={p} /> : <RevealContact postId={p.id} />}
    >
      <View style={styles.body}>
        <PhotoCarousel photoUrls={p.photoUrls} />
        <View style={styles.titleRow}>
          <AppText variant="h1" style={styles.flex}>
            {p.title}
          </AppText>
          <Badge status={p.status} />
        </View>
        <View style={styles.divider} />
        <View style={styles.section}>
          <AppText variant="field">Description</AppText>
          <AppText variant="body" color="secondary">
            {p.description}
          </AppText>
        </View>
        <View style={styles.section}>
          <AppText variant="field">Details</AppText>
          <DetailRows rows={detailRows(p)} />
        </View>
      </View>
    </Screen>
  );
}

/**
 * Rows of the Details card, labelled for each post type.
 * Someone else's post ends with who posted it and their faculty.
 */
function detailRows(p: PostDetail) {
  const found = p.type === 'FOUND';
  return [
    { label: 'Category', value: categoryLabel(p.category, p.categoryOther) },
    // On the owner's own found post, the item's faculty is listed (it is on the found card in
    // the lists). Others see the poster's faculty below instead, so "Faculty" appears only once.
    ...(p.isOwner && found && p.faculty
      ? [{ label: 'Faculty', value: facultyLabel(p.faculty, p.facultyOther) }]
      : []),
    { label: found ? 'Exact Location' : 'Location', value: p.locationText },
    { label: found ? 'Found Date' : 'Lost Date', value: formatDate(p.itemDate) },
    { label: 'Posted Date', value: formatDate(p.createdAt) },
    // The poster's name and faculty (postedBy); never their contact number.
    ...(p.isOwner
      ? []
      : [
          { label: 'Posted By', value: p.postedBy.fullName },
          ...(p.postedBy.faculty
            ? [{ label: 'Faculty', value: facultyLabel(p.postedBy.faculty) }]
            : []),
        ]),
  ];
}

/**
 * Reveal Contact. The number is fetched only on press, kept only in this
 * screen's state, and shown with a Call button.
 */
function RevealContact({ postId }: { postId: string }) {
  const reveal = useRevealContact(postId);
  const number = reveal.data?.contactNumber;

  if (number) {
    return (
      <Card>
        <View style={styles.contact}>
          <View style={styles.flex}>
            <AppText variant="body" color="secondary">
              Contact number
            </AppText>
            <AppText variant="h1" selectable accessibilityLabel={`Contact number ${number}`}>
              {number}
            </AppText>
          </View>
          <Button
            label="Call"
            leadingIcon="phone"
            fullWidth={false}
            // Spaces are fine for display; the dialler gets digits only.
            onPress={() => void Linking.openURL(`tel:${number.replace(/\s/g, '')}`)}
          />
        </View>
      </Card>
    );
  }

  return (
    <>
      <Button
        label="Reveal Contact"
        leadingIcon="phone"
        size="large"
        onPress={() => reveal.mutate()}
        loading={reveal.isPending}
      />
      <AppText
        variant="helper"
        color={reveal.isError ? 'danger' : 'secondary'}
        align="center"
        accessibilityLiveRegion="polite"
      >
        {reveal.isError ? errorMessage(reveal.error) : 'This will show the phone number.'}
      </AppText>
    </>
  );
}

/**
 * Owner buttons: Mark as Returned / Found (full width, outline), then Edit Post and Delete Post.
 * Marking is final, so a closed post shows a note instead of the button.
 */
function OwnerActions({ post }: { post: PostDetail }) {
  const setStatus = useSetPostStatus(post.id);
  const deletePost = useDeletePost(post.id);
  const [dialog, setDialog] = useState<'close' | 'delete' | null>(null);

  const closed = post.status === CLOSED_STATUS[post.type];
  const closedWord = post.type === 'FOUND' ? 'Returned' : 'Found';
  const error = setStatus.error ?? deletePost.error;

  return (
    <>
      {closed ? (
        <InfoBox>
          {`This post is marked as ${closedWord}. Closed posts can't be made active again.`}
        </InfoBox>
      ) : (
        <Button
          label={`Mark as ${closedWord}`}
          variant="outline"
          leadingIcon="circle-check"
          onPress={() => setDialog('close')}
        />
      )}
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button
            label="Edit Post"
            leadingIcon="pencil"
            onPress={() => router.push(`/posts/${post.id}/edit`)}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="Delete Post"
            variant="danger"
            leadingIcon="trash-2"
            onPress={() => setDialog('delete')}
          />
        </View>
      </View>
      {error && (
        <AppText variant="body" color="danger" align="center" accessibilityLiveRegion="polite">
          {errorMessage(error)}
        </AppText>
      )}

      <ConfirmDialog
        visible={dialog === 'close'}
        icon="circle-check"
        title={`Mark as ${closedWord}?`}
        message={
          post.type === 'FOUND'
            ? 'Do this once the item is back with its owner. The post will show as Returned and cannot be made active again.'
            : 'Do this once you have your item back. The post will show as Found and cannot be made active again.'
        }
        // Short, so it fits the dialog's half-width button.
        confirmLabel={`Mark ${closedWord}`}
        loading={setStatus.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          setStatus.mutate(CLOSED_STATUS[post.type], { onSettled: () => setDialog(null) })
        }
      />
      <ConfirmDialog
        visible={dialog === 'delete'}
        icon="trash-2"
        tone="danger"
        title="Delete this post?"
        message="The post and its photos will be removed for everyone. This can't be undone."
        confirmLabel="Delete"
        loading={deletePost.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          deletePost.mutate(undefined, {
            onSuccess: () => {
              setDialog(null);
              router.back();
            },
            onError: () => setDialog(null),
          })
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  divider: { height: sizes.hairline, backgroundColor: colors.border.divider },
  section: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  contact: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
