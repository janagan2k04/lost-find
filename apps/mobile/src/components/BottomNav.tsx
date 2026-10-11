import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, elevation, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type TabKey = 'home' | 'my-posts' | 'notifications' | 'profile';

const tabs: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'home', label: 'Home', icon: 'house' },
  { key: 'my-posts', label: 'My Posts', icon: 'file-text' },
  { key: 'notifications', label: 'Notifications', icon: 'bell' },
  { key: 'profile', label: 'Profile', icon: 'user' },
];

type BottomNavProps = {
  active: TabKey;
  onPress: (tab: TabKey) => void;
  /** Red dot on the bell when there are unread notifications. */
  hasUnread?: boolean;
};

/**
 * Tab bar (Design System → Bottom Nav). The active tab gets the blue pill and bold label.
 * In Phase U it is plugged into Expo Router's Tabs as a custom `tabBar`.
 */
export function BottomNav({ active, onPress, hasUnread = false }: BottomNavProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onPress(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
            style={styles.tab}
          >
            <View style={[styles.pill, isActive && styles.pillActive]}>
              <Icon name={tab.icon} color={isActive ? 'accent' : 'default'} />
              {tab.key === 'notifications' && hasUnread && <View style={styles.dot} />}
            </View>
            <AppText variant={isActive ? 'badge' : 'body'} color={isActive ? 'link' : 'secondary'}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    minHeight: sizes.bottomNav,
    backgroundColor: colors.bg.surface,
    ...elevation.nav,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
  pill: {
    width: sizes.navPill.width,
    height: sizes.navPill.height,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: colors.bg.info },
  // Unread dot on the top-right of the bell.
  dot: {
    position: 'absolute',
    top: spacing.xxs,
    right: sizes.navPill.width / 2 - sizes.icon.default / 2,
    width: sizes.unreadDot,
    height: sizes.unreadDot,
    borderRadius: radius.full,
    backgroundColor: colors.text.danger,
  },
});
