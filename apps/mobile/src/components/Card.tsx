import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, opacity, radius, sizes, spacing } from '@/theme';

type CardProps = {
  children: ReactNode;
  /** Makes the whole card pressable (item cards, list groups). */
  onPress?: () => void;
  /** Inner padding; `none` for cards that lay out their own rows (ListRow groups). */
  padding?: 'none' | 'md';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** White surface with the divider border and card radius, used by every list card. */
export function Card({ children, onPress, padding = 'md', style, accessibilityLabel }: CardProps) {
  const cardStyle = [styles.card, padding === 'md' && styles.padded, style];
  if (!onPress) return <View style={cardStyle}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.surface,
    borderColor: colors.border.default,
    borderWidth: sizes.hairline,
    borderRadius: radius.lg,
  },
  padded: { padding: spacing.md },
  pressed: { opacity: opacity.pressed },
});
