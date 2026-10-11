import type { PostSummary } from '@lostfind/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { radius, sizes, spacing } from '@/theme';
import { formatDate } from '@/utils/format';
import { AppText } from './AppText';
import { Badge } from './Badge';
import { Card } from './Card';
import { Icon } from './Icon';
import { ItemThumbnail } from './ItemThumbnail';

type ItemCardProps = {
  post: Pick<
    PostSummary,
    'title' | 'status' | 'locationText' | 'itemDate' | 'description' | 'thumbnailUrl' | 'category'
  >;
  onPress: () => void;
};

/**
 * List row for a found or lost post (Design System → Item Card).
 * Left: the first photo, or the category's ItemThumbnail when there is none.
 */
export function ItemCard({ post, onPress }: ItemCardProps) {
  return (
    <Card onPress={onPress} accessibilityLabel={`${post.title}, ${post.status.toLowerCase()}`}>
      <View style={styles.row}>
        {post.thumbnailUrl ? (
          <Image source={{ uri: post.thumbnailUrl }} style={styles.photo} contentFit="cover" />
        ) : (
          <ItemThumbnail category={post.category} />
        )}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <AppText variant="cardTitle" numberOfLines={1} style={styles.title}>
              {post.title}
            </AppText>
            <Badge status={post.status} />
          </View>
          <View style={styles.metaRow}>
            <Icon name="map-pin" size="sm" color="muted" />
            <AppText variant="body" color="secondary" numberOfLines={1} style={styles.flex}>
              {post.locationText}
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <Icon name="calendar" size="sm" color="muted" />
            <AppText variant="body" color="secondary">
              {formatDate(post.itemDate)}
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <AppText variant="body" color="secondary" numberOfLines={2} style={styles.flex}>
              {post.description}
            </AppText>
            <Icon name="chevron-right" size="md" color="muted" />
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  photo: { width: sizes.thumbnail, height: sizes.thumbnail, borderRadius: radius.lg },
  body: { flex: 1, gap: spacing.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
});
