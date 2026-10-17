import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, sizes, spacing, textStyles } from '@/theme';
import { AppText } from './AppText';
import { Field, fieldBoxStyles } from './Field';
import { Icon, type IconName } from './Icon';

type InputProps = Pick<
  TextInputProps,
  | 'placeholder'
  | 'keyboardType'
  | 'autoCapitalize'
  | 'autoComplete'
  | 'autoCorrect'
  | 'textContentType'
  | 'returnKeyType'
  | 'onSubmitEditing'
  | 'editable'
> & {
  label?: string;
  required?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  /** Leading icon inside the box, e.g. pencil-line, map-pin, phone. */
  icon?: IconName;
  error?: string;
  helper?: string;
  /** With `showCounter`, shows "11/100" inside the box (post forms). */
  maxLength?: number;
  showCounter?: boolean;
  /** Password field with an eye / eye-off toggle. */
  secure?: boolean;
  /** Taller box for descriptions; the counter moves to the bottom right. */
  multiline?: boolean;
  /**
   * Read-only "Verified Details" field: grey box, grey text and a lock
   * icon on the right. Implies `editable={false}`.
   */
  locked?: boolean;
  /** Lets react-hook-form focus the field on a validation error. */
  ref?: Ref<TextInput>;
};

/**
 * Text field: label above, 40 px box, optional leading icon.
 * Works with react-hook-form through `Controller` (value / onChangeText / onBlur / ref).
 */
export function Input({
  label,
  required,
  value,
  onChangeText,
  onBlur,
  icon,
  error,
  helper,
  maxLength,
  showCounter = false,
  secure = false,
  multiline = false,
  editable: editableProp = true,
  locked = false,
  ref,
  ...textInputProps
}: InputProps) {
  const editable = editableProp && !locked;
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const counter = showCounter && maxLength ? `${value.length}/${maxLength}` : null;

  return (
    <Field label={label} required={required} error={error} helper={helper}>
      <View
        style={[
          fieldBoxStyles.box,
          multiline && styles.multilineBox,
          focused && fieldBoxStyles.focused,
          !!error && fieldBoxStyles.error,
          !editable && fieldBoxStyles.disabled,
        ]}
      >
        {icon && (
          <View style={multiline && styles.multilineIcon}>
            <Icon name={icon} size="lg" />
          </View>
        )}
        <View style={styles.inputColumn}>
          <TextInput
            {...textInputProps}
            ref={ref}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              onBlur?.();
            }}
            editable={editable}
            maxLength={maxLength}
            multiline={multiline}
            secureTextEntry={secure && hidden}
            placeholderTextColor={colors.text.placeholder}
            textAlignVertical={multiline ? 'top' : 'center'}
            accessibilityLabel={label}
            style={[styles.input, multiline && styles.multilineInput, locked && styles.lockedInput]}
          />
          {multiline && counter && (
            <AppText variant="counter" color="secondary" align="right">
              {counter}
            </AppText>
          )}
        </View>
        {!multiline && counter && (
          <AppText variant="counter" color="secondary">
            {counter}
          </AppText>
        )}
        {locked && <Icon name="lock" size="lg" color="muted" />}
        {secure && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={spacing.xs}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Icon name={hidden ? 'eye-off' : 'eye'} size="lg" />
          </Pressable>
        )}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  inputColumn: { flex: 1 },
  input: {
    ...textStyles.input,
    color: colors.text.primary,
    paddingVertical: spacing.xs,
  },
  multilineBox: {
    minHeight: sizes.textarea,
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  multilineIcon: { paddingTop: spacing.xs },
  lockedInput: { color: colors.text.secondary },
  multilineInput: { minHeight: sizes.textarea - spacing.xl },
});
