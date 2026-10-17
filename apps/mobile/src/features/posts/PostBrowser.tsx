import type { PostSummary, PostType } from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  AppText,
  DateRangeSheet,
  EmptyState,
  ErrorState,
  Fab,
  FilterChip,
  ItemCard,
  LoadingState,
  LogoHeader,
  MultiSelectSheet,
  OfflineBanner,
  Tabs,
} from '@/components';
import { flattenPages, usePostList } from '@/queries';
import { colors, screenMargin, sizes, spacing } from '@/theme';
import { isOffline } from '@/utils/errors';
import {
  activeCount,
  categoryOptions,
  chipLabels,
  chipsFor,
  emptyFilters,
  facultyOptions,
  hasActiveFilters,
  statusOptions,
  toListQuery,
  type FilterKey,
  type PostFilters,
} from './filters';

type PostBrowserProps = {
  /** My Posts: only the signed-in user's posts, plus the floating "+". */
  mine?: boolean;
};

const tabItems: { key: PostType; label: string }[] = [
  { key: 'FOUND', label: 'Found Items' },
  { key: 'LOST', label: 'Lost Items' },
];

/**
 * Home and My Posts: logo header, Found / Lost tabs, filter chips and the post list.
 * Each tab keeps its own filters, so switching tabs doesn't lose them.
 */
export function PostBrowser({ mine = false }: PostBrowserProps) {
  const [type, setType] = useState<PostType>('FOUND');
  const [filtersByType, setFiltersByType] = useState<Record<PostType, PostFilters>>({
    FOUND: emptyFilters,
    LOST: emptyFilters,
  });
  const [openSheet, setOpenSheet] = useState<FilterKey | null>(null);

  const filters = filtersByType[type];
  const setFilters = (patch: Partial<PostFilters>) =>
    setFiltersByType((all) => ({ ...all, [type]: { ...all[type], ...patch } }));
  const clearFilters = () => setFiltersByType((all) => ({ ...all, [type]: emptyFilters }));
  const filtered = hasActiveFilters(filters, type);

  const list = usePostList(toListQuery(type, filters, mine));
  const posts = flattenPages(list.data);

  const openNewPost = () =>
    router.push({ pathname: '/posts/new', params: { type: type.toLowerCase() } });

  /** What the list shows when it has no rows: loading, error, or one of the empty states. */
  const renderEmpty = () => {
    if (list.isPending) return <LoadingState />;
    if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
    if (filtered) {
      return (
        <EmptyState
          icon="search"
          title="No items match these filters"
          message="Try fewer filters or a wider date range."
          action={{ label: 'Clear filters', onPress: clearFilters }}
        />
      );
    }
    const noun = type === 'FOUND' ? 'found' : 'lost';
    return mine ? (
      <EmptyState
        icon="file-text"
        title={`You haven't posted any ${noun} items`}
        message={
          type === 'FOUND'
            ? 'Found something on campus? Post it so the owner can find it.'
            : 'Lost something? Post it so others can tell you if they find it.'
        }
        action={{ label: `Post a ${noun} item`, onPress: openNewPost }}
      />
    ) : (
      <EmptyState
        icon={type === 'FOUND' ? 'search' : 'file-text'}
        title={`No ${noun} items yet`}
        message={
          type === 'FOUND'
            ? 'Items handed in across the university will appear here.'
            : 'Items students have lost will appear here.'
        }
      />
    );
  };

  return (
    <View style={styles.root}>
      <LogoHeader />
      {/* Shown over cached results when a refresh fails because the phone is offline. */}
      {list.data && isOffline(list.error) && <OfflineBanner />}

      <View style={styles.controls}>
        <Tabs items={tabItems} value={type} onChange={setType} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {chipsFor(type).map((key) => (
            <FilterChip
              key={key}
              label={chipLabels[key]}
              count={activeCount(filters, key)}
              onPress={() => setOpenSheet(key)}
            />
          ))}
          {filtered && (
            <Pressable
              onPress={clearFilters}
              accessibilityRole="button"
              hitSlop={spacing.xs}
              style={styles.clear}
            >
              <AppText variant="labelLarge" color="link">
                Clear
              </AppText>
            </Pressable>
          )}
        </ScrollView>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(p: PostSummary) => p.id}
        renderItem={({ item }) => (
          <ItemCard post={item} onPress={() => router.push(`/posts/${item.id}`)} />
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          list.isFetchingNextPage ? <ActivityIndicator color={colors.brand.primary} /> : null
        }
        contentContainerStyle={[styles.listContent, mine && styles.fabSpace]}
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

      {mine && (
        <Fab
          onPress={openNewPost}
          accessibilityLabel={type === 'FOUND' ? 'Post a found item' : 'Post a lost item'}
        />
      )}

      <MultiSelectSheet
        visible={openSheet === 'category'}
        title="Category"
        options={categoryOptions}
        selected={filters.category}
        onApply={(category) => setFilters({ category })}
        onClose={() => setOpenSheet(null)}
      />
      <MultiSelectSheet
        visible={openSheet === 'faculty'}
        title="Faculty"
        options={facultyOptions}
        selected={filters.faculty}
        onApply={(faculty) => setFilters({ faculty })}
        onClose={() => setOpenSheet(null)}
      />
      <MultiSelectSheet
        visible={openSheet === 'status'}
        title="Status"
        options={statusOptions(type)}
        selected={filters.status}
        onApply={(status) => setFilters({ status })}
        onClose={() => setOpenSheet(null)}
      />
      <DateRangeSheet
        visible={openSheet === 'date'}
        title={type === 'FOUND' ? 'Date found' : 'Date lost'}
        value={{ from: filters.from, to: filters.to }}
        onApply={({ from, to }) => setFilters({ from, to })}
        onClose={() => setOpenSheet(null)}
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  controls: { paddingHorizontal: screenMargin.list, paddingTop: spacing.md, gap: spacing.md },
  chips: { gap: spacing.xs, alignItems: 'center', paddingBottom: spacing.xxs },
  clear: { paddingHorizontal: spacing.xs },
  listContent: { flexGrow: 1, padding: screenMargin.list },
  // Room under the last card so the floating "+" doesn't cover it.
  fabSpace: { paddingBottom: sizes.fab + spacing.xxl },
  separator: { height: spacing.sm },
});
