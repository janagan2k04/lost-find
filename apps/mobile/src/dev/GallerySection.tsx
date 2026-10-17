import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components';
import { colors, sizes, spacing } from '@/theme';

/** A titled block on the gallery, matching a section of the design-system image. */
export function GallerySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="h1">{title}</AppText>
      {children}
    </View>
  );
}

/** A labelled example inside a section ("Button — primary"). */
export function Example({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.example}>
      <AppText variant="field" color="secondary">
        {label}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
    paddingVertical: spacing.xl,
    borderBottomWidth: sizes.hairline,
    borderBottomColor: colors.border.divider,
  },
  example: { gap: spacing.xs },
});
