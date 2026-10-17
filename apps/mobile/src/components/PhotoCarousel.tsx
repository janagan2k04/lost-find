import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { Icon } from './Icon';

type PhotoCarouselProps = {
  /** Up to 5 photo URLs. With none, the grey placeholder with an image icon is shown. */
  photoUrls: string[];
};

/**
 * Swipeable photos at the top of the item details screens, with page dots underneath.
 */
export function PhotoCarousel({ photoUrls }: PhotoCarouselProps) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  if (photoUrls.length === 0) {
    return (
      <View style={[styles.frame, styles.placeholder]} accessibilityLabel="No photo">
        <Icon name="image" size="default" color="muted" />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.frame} onLayout={onLayout}>
        {width > 0 && (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScroll}
          >
            {photoUrls.map((url, i) => (
              <Image
                key={url}
                source={{ uri: url }}
                style={{ width, height: sizes.detailPhoto }}
                contentFit="cover"
                accessibilityLabel={`Photo ${i + 1} of ${photoUrls.length}`}
              />
            ))}
          </ScrollView>
        )}
      </View>
      {photoUrls.length > 1 && (
        <View style={styles.dots}>
          {photoUrls.map((url, i) => (
            <View key={url} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  frame: {
    height: sizes.detailPhoto,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bg.muted,
  },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xxs },
  dot: {
    width: sizes.carouselDot,
    height: sizes.carouselDot,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
  },
  dotActive: { backgroundColor: colors.brand.primary },
});
