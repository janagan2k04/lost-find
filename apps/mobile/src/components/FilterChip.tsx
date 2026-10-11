import { Pressable, StyleSheet } from 'react-native';
import { colors, opacity, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type FilterChipProps = {
  label: string;
  onPress: () => void;
  /**
   * How many values of this filter are applied. Above 0 the chip shows the active look
   * (navy border, info background, count). Only the default look is drawn in the design,
   * so confirm the active look with the team (phase-0-guide step 8).
   */
  count?: number;
};

/** 36 px quick-filter chip under the tabs: Category, Faculty, Date, Status. */
export function FilterChip({ label, onPress, count = 0 }: FilterChipProps) {
  const active = count > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={active ? `${label}, ${count} selected` : label}
      style={({ pressed }) => [styles.chip, active && styles.active, pressed && styles.pressed]}
    >
      <AppText variant={active ? 'labelLarge' : 'bodyLarge'}>
        {active ? `${label} (${count})` : label}
      </AppText>
      <Icon name="chevron-down" size="sm" color={active ? 'primary' : 'default'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: sizes.filterChip,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    borderRadius: radius.full,
    borderWidth: sizes.hairline,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignSelf: 'flex-start',
  },
  active: {
    borderColor: colors.brand.primary,
    borderWidth: sizes.borderStrong,
    backgroundColor: colors.bg.info,
  },
  pressed: { opacity: opacity.pressed },
});
