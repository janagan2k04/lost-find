import { StyleSheet, View } from 'react-native';
import { colors, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Card } from './Card';

type DetailRowsProps = {
  /** Label on the left (grey), value on the right (navy). */
  rows: { label: string; value: string }[];
};

/**
 * The "Details" card on the item details screens:
 * Category, Exact Location / Location, Found Date / Lost Date, Posted Date, and on someone
 * else's post Posted By and Faculty.
 */
export function DetailRows({ rows }: DetailRowsProps) {
  return (
    <Card padding="none">
      {rows.map((row, i) => (
        <View key={row.label} style={styles.wrap}>
          <View style={styles.row}>
            <AppText variant="body" color="secondary">
              {row.label}
            </AppText>
            <AppText variant="bodyLarge" align="right" style={styles.value}>
              {row.value}
            </AppText>
          </View>
          {i < rows.length - 1 && <View style={styles.divider} />}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.md },
  row: {
    minHeight: sizes.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  // The value takes the rest of the row and wraps if it is long.
  value: { flex: 1 },
  divider: { height: sizes.hairline, backgroundColor: colors.border.divider },
});
