import { Text, type TextProps, type TextStyle, type StyleProp } from 'react-native';
import { colors, textStyles, type TextColor, type TextVariant } from '@/theme';

type AppTextProps = Omit<TextProps, 'style'> & {
  /** Text style from the design system (Typography section). */
  variant?: TextVariant;
  /** Semantic text colour token. */
  color?: TextColor;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
};

/**
 * The only way screens render text. It applies a design-system text style and a colour
 * token, so no screen sets font family, size or colour by hand.
 */
export function AppText({
  variant = 'body',
  color = 'primary',
  align,
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[textStyles[variant], { color: colors.text[color], textAlign: align }, style]}
    />
  );
}
