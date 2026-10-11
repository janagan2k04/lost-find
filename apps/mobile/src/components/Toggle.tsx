import { Pressable, StyleSheet, View } from 'react-native';
import { colors, opacity, radius, sizes, spacing } from '@/theme';

type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** 40 × 22 on/off switch (Design System → Toggle). On = blue track, off = grey track. */
export function Toggle({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: ToggleProps) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      hitSlop={spacing.xs}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      style={[
        styles.track,
        { backgroundColor: value ? colors.text.link : colors.border.default },
        value ? styles.on : styles.off,
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

// The knob sits 2 px from the track edge: (22 - 18) / 2.
const inset = (sizes.toggleHeight - sizes.toggleKnob) / 2;

const styles = StyleSheet.create({
  track: {
    width: sizes.toggleWidth,
    height: sizes.toggleHeight,
    borderRadius: radius.full,
    paddingHorizontal: inset,
    justifyContent: 'center',
  },
  on: { alignItems: 'flex-end' },
  off: { alignItems: 'flex-start' },
  knob: {
    width: sizes.toggleKnob,
    height: sizes.toggleKnob,
    borderRadius: radius.full,
    backgroundColor: colors.bg.surface,
  },
  disabled: { opacity: opacity.disabled },
});
