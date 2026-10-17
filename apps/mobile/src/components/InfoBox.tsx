import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type InfoBoxProps = {
  children: ReactNode;
};

/**
 * Light-blue note with an info icon: the email hint on Register, the
 * "contact your faculty admin" note on Edit Profile.
 */
export function InfoBox({ children }: InfoBoxProps) {
  return (
    <View style={styles.box}>
      <Icon name="info" size="md" color="accent" />
      <AppText variant="body" color="secondary" style={styles.text}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.bg.info,
  },
  text: { flex: 1 },
});
