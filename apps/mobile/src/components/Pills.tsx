import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';

/** Amber count on the Pending Registrations row of the admin profile (20 px high). */
export function CountPill({ count }: { count: number }) {
  return (
    <View style={[styles.pill, styles.count]} accessibilityLabel={`${count} pending`}>
      <AppText variant="badge" color="onAccent">
        {count > 99 ? '99+' : count}
      </AppText>
    </View>
  );
}

/** Role under the email on the admin profile, e.g. "Faculty Admin - UCSC" (24 px high). */
export function RoleBadge({ label }: { label: string }) {
  return (
    <View style={[styles.pill, styles.role]}>
      <AppText variant="badge" color="link">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  count: {
    minWidth: sizes.countPill,
    height: sizes.countPill,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.brand.accent,
  },
  role: {
    height: sizes.roleBadge,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.bg.info,
  },
});
