import type { PostStatus } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing, type TextColor } from '@/theme';
import { AppText } from './AppText';

/** Look of each status: Active is green, Returned / Found are blue (Design System → Badge). */
const looks: Record<PostStatus, { label: string; bg: string; text: TextColor }> = {
  ACTIVE: { label: 'Active', bg: colors.bg.success, text: 'success' },
  RETURNED: { label: 'Returned', bg: colors.bg.info, text: 'link' },
  FOUND: { label: 'Found', bg: colors.bg.info, text: 'link' },
};

/** Status pill on item cards and the details screens. */
export function Badge({ status }: { status: PostStatus }) {
  const look = looks[status];
  return (
    <View style={[styles.pill, { backgroundColor: look.bg }]}>
      <AppText variant="badge" color={look.text}>
        {look.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: sizes.badge,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
