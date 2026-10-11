import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes } from '@/theme';
import { initials } from '@/utils/format';
import { AppText } from './AppText';

type AvatarProps = {
  fullName: string;
  /** Profile photo; without one the initials are shown (PLAN.md 9.14). */
  photoUrl?: string | null;
  /** sm 40 px (user and registration cards), lg 88 px (profile). */
  size?: keyof typeof sizes.avatar;
};

/** Round profile picture, or navy circle with white initials. */
export function Avatar({ fullName, photoUrl, size = 'sm' }: AvatarProps) {
  const dimension = sizes.avatar[size];
  const circle = { width: dimension, height: dimension, borderRadius: radius.full };

  if (photoUrl) {
    return (
      <Image
        source={{ uri: photoUrl }}
        style={circle}
        contentFit="cover"
        accessibilityLabel={fullName}
      />
    );
  }
  return (
    <View style={[styles.initials, circle]} accessibilityLabel={fullName}>
      <AppText variant={size === 'lg' ? 'displayLarge' : 'labelLarge'} color="onPrimary">
        {initials(fullName)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  initials: {
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
