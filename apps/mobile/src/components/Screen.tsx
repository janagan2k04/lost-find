import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, screenMargin, spacing } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  /** `form` = 26 px side margin, `list` = 16 px. */
  variant?: 'form' | 'list';
  /** Wrap the content in a ScrollView. Forms use this; it also keeps fields above the keyboard. */
  scroll?: boolean;
  /** Content drawn above the padded area, e.g. a Header or the logo block. */
  header?: ReactNode;
  /** Pinned under the scrolling content, e.g. the Reveal Contact or Save button. */
  footer?: ReactNode;
  /** Safe-area edges to pad. Tab screens drop 'bottom' because the BottomNav handles it. */
  edges?: Edge[];
};

/** Page wrapper: safe area, page background, the screen side margin and keyboard avoidance. */
export function Screen({
  children,
  variant = 'form',
  scroll = false,
  header,
  footer,
  edges = ['bottom'],
}: ScreenProps) {
  const padding = { paddingHorizontal: screenMargin[variant], paddingVertical: spacing.md };
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {header}
      {/* Android draws edge to edge, so the window doesn't resize for the keyboard: pad instead. */}
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.grow, padding]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, padding]}>{children}</View>
        )}
        {footer && (
          <View style={[styles.footer, { paddingHorizontal: screenMargin[variant] }]}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  footer: { paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm },
});
