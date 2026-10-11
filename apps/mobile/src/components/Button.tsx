import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, opacity, radius, sizes, spacing, type IconColor, type TextColor } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'outline' | 'danger';
export type ButtonSize = 'default' | 'large' | 'small';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** primary = main action (amber), outline = secondary (navy), danger = destructive (red). */
  variant?: ButtonVariant;
  /** default 44 px, large 48 px (welcome screen), small 32 px (Promote / Revoke). */
  size?: ButtonSize;
  /** Icon after the label, e.g. arrow-right on Register. */
  trailingIcon?: IconName;
  /** Icon before the label, e.g. x on Reject, check on Approve, phone on Reveal Contact. */
  leadingIcon?: IconName;
  disabled?: boolean;
  /** Shows a spinner instead of the label and blocks presses. */
  loading?: boolean;
  /** Stretch to the parent's width. Small buttons hug their label by default. */
  fullWidth?: boolean;
  accessibilityLabel?: string;
};

/** Per-variant colours, all from theme tokens. */
const variantStyles: Record<
  ButtonVariant,
  { bg: string; border: string; text: TextColor; icon: IconColor; spinner: string }
> = {
  primary: {
    bg: colors.brand.accent,
    border: colors.brand.accent,
    text: 'onAccent',
    icon: 'onAccent',
    spinner: colors.text.onAccent,
  },
  outline: {
    bg: colors.bg.surface,
    border: colors.brand.primary,
    text: 'primary',
    icon: 'primary',
    spinner: colors.brand.primary,
  },
  danger: {
    bg: colors.bg.surface,
    border: colors.text.danger,
    text: 'danger',
    icon: 'danger',
    spinner: colors.text.danger,
  },
};

const heights: Record<ButtonSize, number> = {
  default: sizes.button,
  large: sizes.buttonLarge,
  small: sizes.buttonSmall,
};

/** Pill button (Design System → Button). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'default',
  trailingIcon,
  leadingIcon,
  disabled = false,
  loading = false,
  fullWidth = size !== 'small',
  accessibilityLabel,
}: ButtonProps) {
  const v = variantStyles[variant];
  const inactive = disabled || loading;
  const textVariant = size === 'large' ? 'buttonLarge' : size === 'small' ? 'labelLarge' : 'button';
  const iconSize = size === 'small' ? 'sm' : 'md';

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height: heights[size],
          backgroundColor: v.bg,
          borderColor: v.border,
          paddingHorizontal: size === 'small' ? spacing.md : spacing.lg,
        },
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        pressed && !inactive && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.spinner} />
      ) : (
        <View style={styles.content}>
          {leadingIcon && <Icon name={leadingIcon} size={iconSize} color={v.icon} />}
          <AppText variant={textVariant} color={v.text}>
            {label}
          </AppText>
          {trailingIcon && <Icon name={trailingIcon} size={iconSize} color={v.icon} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.full,
    borderWidth: sizes.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  disabled: { opacity: opacity.disabled },
  pressed: { opacity: opacity.pressed },
});
