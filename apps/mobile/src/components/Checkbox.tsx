import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Label text; may contain nested AppText links (Terms and Conditions, Privacy Policy). */
  children: ReactNode;
  error?: string;
};

/** Square checkbox with a label, e.g. the terms agreement on the register form. */
export function Checkbox({ checked, onChange, children, error }: CheckboxProps) {
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        style={styles.row}
      >
        <View style={[styles.box, checked && styles.boxChecked, !!error && styles.boxError]}>
          {checked && <Icon name="check" size="xs" color="onPrimary" />}
        </View>
        <AppText variant="body" style={styles.label}>
          {children}
        </AppText>
      </Pressable>
      {error && (
        <AppText variant="helper" color="danger">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  box: {
    width: sizes.checkbox,
    height: sizes.checkbox,
    borderRadius: radius.sm,
    borderWidth: sizes.borderStrong,
    borderColor: colors.icon.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.text.link, borderColor: colors.text.link },
  boxError: { borderColor: colors.text.danger },
  label: { flex: 1 },
});
