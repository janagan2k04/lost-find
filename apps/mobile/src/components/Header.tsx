import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, elevation, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type HeaderProps = {
  title: string;
  /** Back arrow handler. Omit on screens without a back arrow. */
  onBack?: () => void;
  /** Pad for the status bar. Turn off when the header sits inside something already padded. */
  safeTop?: boolean;
};

/** White bar with a back arrow and a centred screen title, casting Elevation/Header. */
export function Header({ title, onBack, safeTop = true }: HeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: safeTop ? insets.top : 0 }]}>
      <View style={styles.row}>
        <View style={styles.side}>
          {onBack && (
            <Pressable
              onPress={onBack}
              hitSlop={spacing.sm}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Icon name="arrow-left" color="primary" />
            </Pressable>
          )}
        </View>
        <AppText variant="screenTitle" align="center" numberOfLines={1} style={styles.title}>
          {title}
        </AppText>
        {/* Empty block on the right keeps the title centred. */}
        <View style={styles.side} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.bg.surface, zIndex: 1, ...elevation.header },
  row: {
    height: sizes.headerBar,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  side: { width: sizes.icon.default + spacing.sm },
  title: { flex: 1 },
});
