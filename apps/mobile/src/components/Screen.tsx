import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, screenMargin, spacing } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  /** `form` = 26 px side margin, `list` = 16 px (Design System → Spacing). */
  variant?: 'form' | 'list';
  /** Wrap the content in a ScrollView. */
  scroll?: boolean;
  /** Content drawn above the padded area, e.g. a Header or the logo block. */
  header?: ReactNode;
  /** Safe-area edges to pad. Tab screens drop 'bottom' because the BottomNav handles it. */
  edges?: Edge[];
};

/** Page wrapper: safe area, page background and the screen side margin. */
export function Screen({
  children,
  variant = 'form',
  scroll = false,
  header,
  edges = ['bottom'],
}: ScreenProps) {
  const padding = { paddingHorizontal: screenMargin[variant], paddingVertical: spacing.md };
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {header}
      {scroll ? (
        <ScrollView
          contentContainerStyle={padding}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, padding]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  fill: { flex: 1 },
});
