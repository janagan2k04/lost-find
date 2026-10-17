import { Pressable, StyleSheet, View } from 'react-native';
import { colors, opacity, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { CountPill } from './Pills';
import { Toggle } from './Toggle';

type ListRowProps = {
  /** Leading icon. Settings rows have none. */
  icon?: IconName;
  label: string;
  /** Navigation rows: press handler, shows a chevron. */
  onPress?: () => void;
  /** Amber count before the chevron (Pending Registrations). */
  count?: number;
  /** Settings rows: a Toggle instead of the chevron. */
  toggle?: { value: boolean; onValueChange: (value: boolean) => void };
  /** Text on the right instead of a chevron, e.g. the version number. */
  value?: string;
  /** Log Out is drawn red and bold. */
  tone?: 'default' | 'danger';
  /** Draw the divider under the row (not on the last row of a group). */
  divider?: boolean;
};

/** Row on Profile and Settings: optional icon, label, then a count, toggle, value or chevron. */
export function ListRow({
  icon,
  label,
  onPress,
  count,
  toggle,
  value,
  tone = 'default',
  divider = false,
}: ListRowProps) {
  const danger = tone === 'danger';
  const content = (
    <>
      {icon && <Icon name={icon} color={danger ? 'danger' : 'default'} />}
      <AppText
        variant={danger ? 'labelLarge' : 'bodyLarge'}
        color={danger ? 'danger' : 'primary'}
        style={styles.label}
      >
        {label}
      </AppText>
      {count !== undefined && <CountPill count={count} />}
      {value !== undefined && (
        <AppText variant="bodyLarge" color="secondary">
          {value}
        </AppText>
      )}
      {toggle && (
        <Toggle
          value={toggle.value}
          onValueChange={toggle.onValueChange}
          accessibilityLabel={label}
        />
      )}
      {onPress && !toggle && !danger && <Icon name="chevron-right" size="md" />}
    </>
  );

  return (
    <View style={styles.wrap}>
      {onPress && !toggle ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={styles.row}>{content}</View>
      )}
      {divider && <View style={styles.divider} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.md },
  row: {
    minHeight: sizes.buttonLarge + spacing.xxs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  label: { flex: 1 },
  divider: { height: sizes.hairline, backgroundColor: colors.border.divider },
  pressed: { opacity: opacity.pressed },
});
