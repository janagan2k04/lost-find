import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, opacity, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type PhotoTileProps = {
  /** Local or remote image. Empty tiles show "Add Photo". */
  uri?: string;
  /** Empty tile: open the image picker. */
  onAdd?: () => void;
  /** Filled tile: remove this photo. */
  onRemove?: () => void;
};

/** One photo slot on the post forms; five sit in a row (Design System → Photo Tile). */
export function PhotoTile({ uri, onAdd, onRemove }: PhotoTileProps) {
  if (uri) {
    return (
      <View style={styles.tile}>
        <Image source={{ uri }} style={styles.image} contentFit="cover" />
        {onRemove && (
          <Pressable
            onPress={onRemove}
            hitSlop={spacing.xs}
            accessibilityRole="button"
            accessibilityLabel="Remove photo"
            style={styles.remove}
          >
            <Icon name="x" size="xs" color="onPrimary" />
          </Pressable>
        )}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onAdd}
      accessibilityRole="button"
      accessibilityLabel="Add photo"
      style={({ pressed }) => [styles.tile, styles.empty, pressed && styles.pressed]}
    >
      <Icon name="camera" size="md" color="accent" />
      <AppText variant="counter" color="link">
        Add Photo
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    height: sizes.photoTile,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  empty: {
    backgroundColor: colors.bg.info,
    borderColor: colors.border.dashed,
    borderWidth: sizes.borderStrong,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
  },
  image: { width: '100%', height: '100%' },
  remove: {
    position: 'absolute',
    top: spacing.xxs,
    right: spacing.xxs,
    width: sizes.icon.lg,
    height: sizes.icon.lg,
    borderRadius: radius.full,
    backgroundColor: colors.text.onAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: opacity.pressed },
});
