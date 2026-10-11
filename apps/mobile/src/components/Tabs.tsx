import { Pressable, StyleSheet, View } from 'react-native';
import { colors, sizes, spacing } from '@/theme';
import { AppText } from './AppText';

type TabsProps<T extends string> = {
  items: readonly { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
};

/**
 * Two-segment underline tabs: Found Items / Lost Items (Home.svg), Students / Faculty Admins.
 * The active tab has a blue bold label and a 3 px blue underline.
 */
export function Tabs<T extends string>({ items, value, onChange }: TabsProps<T>) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.tab, active && styles.tabActive]}
          >
            <AppText
              variant={active ? 'labelLarge' : 'bodyLarge'}
              color={active ? 'link' : 'secondary'}
            >
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.border.default,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    // Keeps the label in the same place whether or not the underline is shown.
    borderBottomWidth: sizes.tabIndicator,
    borderBottomColor: 'transparent',
    marginBottom: -sizes.hairline,
  },
  tabActive: { borderBottomColor: colors.text.link },
});
