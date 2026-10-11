import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
  /** Optional call to action, e.g. "Post a found item". */
  action?: { label: string; onPress: () => void };
};

/** Centred "nothing here" block (faculty-admin-pending-registrations-empty.svg). */
export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Icon name={icon} size="default" color="muted" />
      </View>
      <AppText variant="cardTitle" align="center">
        {title}
      </AppText>
      <AppText variant="body" color="secondary" align="center">
        {message}
      </AppText>
      {action && (
        <View style={styles.action}>
          <Button
            label={action.label}
            onPress={action.onPress}
            variant="outline"
            fullWidth={false}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  circle: {
    width: sizes.emptyIcon,
    height: sizes.emptyIcon,
    borderRadius: radius.full,
    backgroundColor: colors.bg.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  action: { marginTop: spacing.sm },
});
