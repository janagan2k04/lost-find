import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { colors, opacity, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Field, fieldBoxStyles } from './Field';
import { Icon, type IconName } from './Icon';

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  /** Optional icon shown in the list and in the box, e.g. wallet for the Wallet category. */
  icon?: IconName;
};

type SelectProps<T extends string> = {
  label?: string;
  required?: boolean;
  placeholder?: string;
  value: T | undefined;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Leading icon in the box, e.g. tag for category, map-pin for faculty. */
  icon?: IconName;
  error?: string;
  helper?: string;
  disabled?: boolean;
};

/**
 * Dropdown (gender, faculty, category): looks like Input with a chevron-down
 * and opens a bottom-sheet list.
 */
export function Select<T extends string>({
  label,
  required,
  placeholder = 'Select',
  value,
  options,
  onChange,
  icon,
  error,
  helper,
  disabled = false,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <Field label={label} required={required} error={error} helper={helper}>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: selected?.label ?? placeholder }}
        style={[
          fieldBoxStyles.box,
          !!error && fieldBoxStyles.error,
          disabled && fieldBoxStyles.disabled,
        ]}
      >
        {icon && <Icon name={icon} size="lg" />}
        {selected?.icon && <Icon name={selected.icon} size="lg" />}
        <AppText
          variant="input"
          color={selected ? 'primary' : 'placeholder'}
          style={styles.value}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </AppText>
        <Icon name="chevron-down" size="lg" />
      </Pressable>

      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? placeholder}>
        <FlatList
          data={options}
          keyExtractor={(o) => o.value}
          renderItem={({ item }) => {
            const isSelected = item.value === value;
            return (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                {item.icon && <Icon name={item.icon} size="lg" />}
                <AppText
                  variant={isSelected ? 'labelLarge' : 'bodyLarge'}
                  color={isSelected ? 'link' : 'primary'}
                  style={styles.value}
                >
                  {item.label}
                </AppText>
                {isSelected && <Icon name="check" size="lg" color="accent" />}
              </Pressable>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </BottomSheet>
    </Field>
  );
}

const styles = StyleSheet.create({
  value: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: sizes.button,
  },
  pressed: { opacity: opacity.pressed },
  separator: { height: sizes.hairline, backgroundColor: colors.border.divider },
});
