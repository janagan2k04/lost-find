import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';

type FieldProps = {
  label?: string;
  /** Shows the red star after the label. */
  required?: boolean;
  /** Error message under the field. Takes the place of the helper text. */
  error?: string;
  /** Grey hint under the field, e.g. "This number will be shown to interested users." */
  helper?: string;
  /** Small grey note at the right end of the label row, e.g. "Add up to 5 photos". */
  aside?: string;
  children: ReactNode;
};

/**
 * Label above, control, then error or helper below. Shared by Input, Select, DateField
 * and RadioGroup so every form field lines up the same way.
 */
export function Field({ label, required, error, helper, aside, children }: FieldProps) {
  return (
    <View style={styles.field}>
      {label && (
        <View style={styles.labelRow}>
          <AppText variant="field" style={styles.label}>
            {label}
            {required && (
              <AppText variant="field" color="required">
                {' *'}
              </AppText>
            )}
          </AppText>
          {aside && (
            <AppText variant="counter" color="secondary">
              {aside}
            </AppText>
          )}
        </View>
      )}
      {children}
      {error ? (
        <AppText variant="helper" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="helper" color="secondary">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

/** The bordered 40 px box used by Input, Select, DateField and SearchInput. */
export const fieldBoxStyles = StyleSheet.create({
  box: {
    minHeight: sizes.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.bg.surface,
    borderColor: colors.border.default,
    borderWidth: sizes.hairline,
    borderRadius: radius.md,
  },
  focused: { borderColor: colors.text.link },
  error: { borderColor: colors.text.danger },
  disabled: { backgroundColor: colors.bg.muted },
});

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { flex: 1 },
});
