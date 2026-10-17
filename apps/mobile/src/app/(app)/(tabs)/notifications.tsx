import type { Notification } from '@lostfind/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  LogoHeader,
  NotificationCard,
  OfflineBanner,
} from '@/components';
import { flattenPages, useMarkNotificationsRead, useNotifications } from '@/queries';
import { colors, screenMargin, spacing } from '@/theme';
import { isOffline } from '@/utils/errors';

/**
 * Notifications tab: account approved, role changes and general notices,
 * newest first. Unread ones keep their dot while the tab is open and are marked read when the
 * user leaves it, which also clears the dot on the bell.
 */
export default function NotificationsTab() {
  const list = useNotifications();
  const { mutate: markRead } = useMarkNotificationsRead();
  const items = flattenPages(list.data);

  // The unread ids on screen right now, read when the tab loses focus.
  const unreadIds = useRef<string[]>([]);
  useEffect(() => {
    unreadIds.current = flattenPages(list.data)
      .filter((n) => n.readAt === null)
      .map((n) => n.id);
  }, [list.data]);

  useFocusEffect(
    useCallback(
      () => () => {
        if (unreadIds.current.length) markRead(unreadIds.current);
      },
      [markRead],
    ),
  );

  const renderEmpty = () => {
    if (list.isPending) return <LoadingState />;
    if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
    return (
      <EmptyState
        icon="bell"
        title="No notifications"
        message="Updates about your account will appear here."
      />
    );
  };

  return (
    <View style={styles.root}>
      <LogoHeader />
      {list.data && isOffline(list.error) && <OfflineBanner />}
      <FlatList
        data={items}
        keyExtractor={(n: Notification) => n.id}
        renderItem={({ item }) => <NotificationCard notification={item} />}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          list.isFetchingNextPage ? <ActivityIndicator color={colors.brand.primary} /> : null
        }
        contentContainerStyle={styles.content}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching && !list.isFetchingNextPage}
            onRefresh={() => void list.refetch()}
            colors={[colors.brand.primary]}
            tintColor={colors.brand.primary}
          />
        }
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  content: { flexGrow: 1, padding: screenMargin.list, paddingTop: spacing.xl },
  separator: { height: spacing.sm },
});
