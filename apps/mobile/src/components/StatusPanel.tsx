import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Tone = 'info' | 'success' | 'warning' | 'danger';

type StatusPanelProps = {
  icon: IconName;
  /** Colour of the icon circle: info (blue), success (green), warning (amber), danger (red). */
  tone?: Tone;
  title: string;
  message: ReactNode;
  /** Buttons under the message, stacked full width. */
  children?: ReactNode;
};

/** Circle background and icon colour for each tone, all from theme tokens. */
const tones: Record<Tone, { bg: string; icon: 'accent' | 'success' | 'onAccent' | 'danger' }> = {
  info: { bg: colors.bg.info, icon: 'accent' },
  success: { bg: colors.bg.success, icon: 'success' },
  warning: { bg: colors.brand.accentSoft, icon: 'onAccent' },
  danger: { bg: colors.bg.danger, icon: 'danger' },
};

/**
 * Full-screen message with an icon, a title, a message and actions.
 * Built from the EmptyState / ConfirmDialog look, for the account states after register and
 * sign-in: "Check your email", "Waiting for approval", "Rejected", "Not registered".
 */
export function StatusPanel({ icon, tone = 'info', title, message, children }: StatusPanelProps) {
  const look = tones[tone];
  return (
    <View style={styles.wrap}>
      <View style={[styles.circle, { backgroundColor: look.bg }]}>
        <Icon name={icon} size="xl" color={look.icon} />
      </View>
      <AppText variant="h1" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="bodyLarge" color="secondary" align="center">
        {message}
      </AppText>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  circle: {
    width: sizes.emptyIcon,
    height: sizes.emptyIcon,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.lg },
});
