import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Field } from './Field';

type RadioGroupProps<T extends string> = {
  label?: string;
  required?: boolean;
  value: T | undefined;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  error?: string;
};

/** Horizontal radio buttons, e.g. Gender: Male / Female / Other on the register form. */
export function RadioGroup<T extends string>({
  label,
  required,
  value,
  options,
  onChange,
  error,
}: RadioGroupProps<T>) {
  return (
    <Field label={label} required={required} error={error}>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              hitSlop={spacing.xxs}
              style={styles.option}
            >
              <View style={[styles.circle, selected && styles.circleSelected]}>
                {selected && <View style={styles.dot} />}
              </View>
              <AppText variant="body">{option.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xl },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  circle: {
    width: sizes.radio,
    height: sizes.radio,
    borderRadius: radius.full,
    borderWidth: sizes.borderStrong,
    borderColor: colors.icon.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSelected: { borderColor: colors.text.link },
  dot: {
    width: sizes.radio / 2,
    height: sizes.radio / 2,
    borderRadius: radius.full,
    backgroundColor: colors.text.link,
  },
});
