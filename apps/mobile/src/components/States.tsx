import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';

/** Centred spinner for a screen or list that is loading. */
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.brand.primary} size="large" />
    </View>
  );
}

type ErrorStateProps = {
  message?: string;
  onRetry?: () => void;
};

/** Error message with a "Try again" button, for failed loads. */
export function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.center}>
      <Icon name="triangle-alert" color="danger" />
      <AppText variant="bodyLarge" color="secondary" align="center">
        {message}
      </AppText>
      {onRetry && (
        <Button
          label="Try again"
          variant="outline"
          leadingIcon="refresh-cw"
          onPress={onRetry}
          fullWidth={false}
        />
      )}
    </View>
  );
}

/** Thin bar shown at the top of the app while the phone is offline. */
export function OfflineBanner() {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Icon name="wifi-off" size="sm" color="onPrimary" />
      <AppText variant="badge" color="onPrimary">
        You&apos;re offline
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xxl,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xxs,
    backgroundColor: colors.brand.primary,
  },
});
