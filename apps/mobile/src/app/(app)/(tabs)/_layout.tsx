import { Tabs } from 'expo-router/tabs';
import { BottomNav, type TabKey } from '@/components';
import { useHasUnread } from '@/queries';

/** The four tabs, in BottomNav order. Route names match the file names in this folder. */
const tabKeys: TabKey[] = ['home', 'my-posts', 'notifications', 'profile'];

/**
 * Bottom tabs: Home, My Posts, Notifications, Profile.
 * Expo Router's Tabs handles the navigation; the bar itself is our BottomNav component.
 */
export default function TabsLayout() {
  const hasUnread = useHasUnread();

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigation }) => {
        const active = state.routes[state.index]?.name as TabKey;
        return (
          <BottomNav
            active={active}
            hasUnread={hasUnread}
            onPress={(tab) => {
              const route = state.routes.find((r) => r.name === tab);
              if (!route) return;
              // Let the tab handle a press on itself (e.g. scroll to top), as React Navigation does.
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented && tab !== active) navigation.navigate(route.name);
            }}
          />
        );
      }}
    >
      {tabKeys.map((key) => (
        <Tabs.Screen key={key} name={key} />
      ))}
    </Tabs>
  );
}
