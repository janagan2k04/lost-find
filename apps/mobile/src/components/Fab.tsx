import { Pressable, StyleSheet } from 'react-native';
import { colors, elevation, opacity, radius, sizes, spacing } from '@/theme';
import { Icon, type IconName } from './Icon';

type FabProps = {
  onPress: () => void;
  accessibilityLabel: string;
  icon?: IconName;
};

/**
 * Floating amber "+" on My Posts: opens Post Found Item or
 * Post Lost Item, depending on the open tab. Sits above the bottom nav, right side.
 */
export function Fab({ onPress, accessibilityLabel, icon = 'plus' }: FabProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Icon name={icon} color="onAccent" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: sizes.fab,
    height: sizes.fab,
    borderRadius: radius.full,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.dialog,
  },
  pressed: { opacity: opacity.pressed },
});
