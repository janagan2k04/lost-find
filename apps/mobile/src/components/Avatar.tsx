import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, opacity, radius, sizes } from '@/theme';
import { initials } from '@/utils/format';
import { AppText } from './AppText';
import { Icon } from './Icon';

type AvatarProps = {
  fullName: string;
  /** Profile photo; without one the initials are shown. */
  photoUrl?: string | null;
  /** sm 40 px (user and registration cards), lg 88 px (profile). */
  size?: keyof typeof sizes.avatar;
  /**
   * Amber badge on the bottom right: a pencil on Profile (opens Edit Profile) or a
   * camera on Edit Profile (opens the photo picker). Makes the avatar pressable.
   */
  badge?: { icon: 'pencil' | 'camera'; onPress: () => void; accessibilityLabel: string };
};

/** Round profile picture, or navy circle with white initials. */
export function Avatar({ fullName, photoUrl, size = 'sm', badge }: AvatarProps) {
  const dimension = sizes.avatar[size];
  const circle = { width: dimension, height: dimension, borderRadius: radius.full };

  const picture = photoUrl ? (
    <Image
      source={{ uri: photoUrl }}
      style={circle}
      contentFit="cover"
      accessibilityLabel={fullName}
    />
  ) : (
    <View style={[styles.initials, circle]} accessibilityLabel={fullName}>
      <AppText variant={size === 'lg' ? 'displayLarge' : 'labelLarge'} color="onPrimary">
        {initials(fullName)}
      </AppText>
    </View>
  );

  if (!badge) return picture;

  return (
    <Pressable
      onPress={badge.onPress}
      accessibilityRole="button"
      accessibilityLabel={badge.accessibilityLabel}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {picture}
      <View style={styles.badge}>
        <Icon name={badge.icon} size="sm" color="onAccent" />
      </View>
    </Pressable>
  );
}

// The badge is a 28 px amber circle with a white ring, overlapping the avatar's edge.
const badgeSize = sizes.badge;

const styles = StyleSheet.create({
  initials: {
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: badgeSize,
    height: badgeSize,
    borderRadius: radius.full,
    backgroundColor: colors.brand.accent,
    borderColor: colors.bg.surface,
    borderWidth: sizes.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: opacity.pressed },
});
