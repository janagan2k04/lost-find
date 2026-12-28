import type { PostSummary } from '@lostfind/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { radius, sizes, spacing } from '@/theme';
import { facultyLabel, formatDate } from '@/utils/format';
import { AppText } from './AppText';
import { Badge } from './Badge';
import { Card } from './Card';
import { Icon } from './Icon';
import { ItemThumbnail } from './ItemThumbnail';
import { Posted } from './Posted';

type ItemCardProps = {
  post: Pick<
    PostSummary,
    | 'type'
    | 'title'
    | 'status'
    | 'locationText'
    | 'faculty'
    | 'facultyOther'
    | 'itemDate'
    | 'description'
    | 'thumbnailUrl'
    | 'category'
  > & { createdAt?: string };
  onPress: () => void;
};

export function ItemCard({ post, onPress }: ItemCardProps) {
  const place =
    post.type === 'FOUND' && post.faculty
      ? facultyLabel(post.faculty, post.facultyOther)
      : post.locationText;

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${post.title}, ${post.status.toLowerCase()}`}
    >
      <View style={styles.row}>
        {post.thumbnailUrl ? (
          <Image
            source={{ uri: post.thumbnailUrl }}
            style={styles.photo}
            contentFit="cover"
          />
        ) : (
          <ItemThumbnail category={post.category} />
        )}

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <AppText
              variant="cardTitle"
              numberOfLines={1}
              style={styles.title}
            >
              {post.title}
            </AppText>

            <Badge status={post.status} />
          </View>

          {/* Posted Time */}
          {post.createdAt && (
            <Posted date={post.createdAt} />
          )}

          <View style={styles.metaRow}>
            <Icon name="map-pin" size="sm" color="muted" />

            <AppText
              variant="body"
              color="secondary"
              numberOfLines={1}
              style={styles.flex}
            >
              {place}
            </AppText>
          </View>

          <View style={styles.metaRow}>
            <Icon name="calendar" size="sm" color="muted" />

            <AppText variant="body" color="secondary">
              {formatDate(post.itemDate)}
            </AppText>
          </View>

          <View style={styles.metaRow}>
            <AppText
              variant="body"
              color="secondary"
              numberOfLines={2}
              style={styles.flex}
            >
              {post.description}
            </AppText>

            <Icon
              name="chevron-right"
              size="md"
              color="muted"
            />
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  photo: {
    width: sizes.thumbnail,
    height: sizes.thumbnail,
    borderRadius: radius.lg,
  },

  body: {
    flex: 1,
    gap: spacing.xxs,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  title: {
    flex: 1,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  flex: {
    flex: 1,
  },
});