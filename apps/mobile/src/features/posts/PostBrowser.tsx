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
  ConfirmDialog,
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
import { dark, toggleMode } from '@/theme/mode';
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
  mine?: boolean;
};

const tabItems: {
  key: PostType;
  label: string;
}[] = [
  { key: 'FOUND', label: 'Found Items' },
  { key: 'LOST', label: 'Lost Items' },
];

export function PostBrowser({
  mine = false,
}: PostBrowserProps) {
  // Dark mode confirmation
  const [confirmTheme, setConfirmTheme] = useState(false);

  // Found and Lost tabs
  const [type, setType] = useState<PostType>('FOUND');

  // Filter states
  const [filtersByType, setFiltersByType] = useState<
    Record<PostType, PostFilters>
  >({
    FOUND: emptyFilters,
    LOST: emptyFilters,
  });

  const [openSheet, setOpenSheet] =
    useState<FilterKey | null>(null);

  const filters = filtersByType[type];

  const setFilters = (patch: Partial<PostFilters>) =>
    setFiltersByType((all) => ({
      ...all,
      [type]: {
        ...all[type],
        ...patch,
      },
    }));

  const clearFilters = () =>
    setFiltersByType((all) => ({
      ...all,
      [type]: emptyFilters,
    }));

  const filtered = hasActiveFilters(filters, type);

  // Load posts
  const list = usePostList(
    toListQuery(type, filters, mine),
  );

  const posts = flattenPages(list.data);

  const openNewPost = () =>
    router.push({
      pathname: '/posts/new',
      params: {
        type: type.toLowerCase(),
      },
    });

  // Empty list and error handling

  const renderEmpty = () => {
    if (list.isPending) {
      return <LoadingState />;
    }

    if (list.isError) {
      return (
        <ErrorState
          error={list.error}
          onRetry={() => void list.refetch()}
        />
      );
    }

    if (filtered) {
      return (
        <EmptyState
          icon="search"
          title="No items match these filters"
          message="Try fewer filters or a wider date range."
          action={{
            label: 'Clear filters',
            onPress: clearFilters,
          }}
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
        action={{
          label: `Post a ${noun} item`,
          onPress: openNewPost,
        }}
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
      {/* App Logo */}

      <LogoHeader />

      {/* Dark Mode Confirmation */}

      <ConfirmDialog
        visible={confirmTheme}
        icon="settings"
        title={
          dark
            ? 'Switch to light mode?'
            : 'Switch to dark mode?'
        }
        message="The app will restart. Unsaved changes and temporary mock posts will be cleared."
        confirmLabel="Switch and restart"
        onCancel={() => setConfirmTheme(false)}
        onConfirm={() => {
          setConfirmTheme(false);

          void toggleMode().catch(() => {
            alert(
              'Unable to change theme. Check device storage.',
            );
          });
        }}
      />

      {/* Dark Mode Button */}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          dark
            ? 'Switch to light mode'
            : 'Switch to dark mode'
        }
        onPress={() => setConfirmTheme(true)}
        style={styles.themeButton}
      >
        <AppText color="primary" variant="labelLarge">
          {dark ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </AppText>
      </Pressable>

      {/* Offline Banner */}

      {list.data && isOffline(list.error) && (
        <OfflineBanner />
      )}

      {/* Found and Lost Tabs */}

      <View style={styles.controls}>
        <Tabs
          items={tabItems}
          value={type}
          onChange={setType}
        />

        {/* Filter Buttons */}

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

          {/* Clear Filters */}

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

      {/* Posts List */}

      <FlatList
        data={posts}
        keyExtractor={(p: PostSummary) => p.id}
        renderItem={({ item }) => (
          <ItemCard
            post={item}
            onPress={() =>
              router.push(`/posts/${item.id}`)
            }
          />
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          list.isFetchingNextPage ? (
            <ActivityIndicator
              color={colors.brand.primary}
            />
          ) : null
        }
        contentContainerStyle={[
          styles.listContent,
          mine && styles.fabSpace,
        ]}
        onEndReached={() => {
          if (
            list.hasNextPage &&
            !list.isFetchingNextPage
          ) {
            void list.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={
              list.isRefetching &&
              !list.isFetchingNextPage
            }
            onRefresh={() => void list.refetch()}
            colors={[colors.brand.primary]}
            tintColor={colors.brand.primary}
          />
        }
      />

      {/* Add New Post Button */}

      {mine && (
        <Fab
          onPress={openNewPost}
          accessibilityLabel={
            type === 'FOUND'
              ? 'Post a found item'
              : 'Post a lost item'
          }
        />
      )}

      {/* Category Filter */}

      <MultiSelectSheet
        visible={openSheet === 'category'}
        title="Category"
        options={categoryOptions}
        selected={filters.category}
        onApply={(category) =>
          setFilters({ category })
        }
        onClose={() => setOpenSheet(null)}
      />

      {/* Faculty Filter */}

      <MultiSelectSheet
        visible={openSheet === 'faculty'}
        title="Faculty"
        options={facultyOptions}
        selected={filters.faculty}
        onApply={(faculty) =>
          setFilters({ faculty })
        }
        onClose={() => setOpenSheet(null)}
      />

      {/* Status Filter */}

      <MultiSelectSheet
        visible={openSheet === 'status'}
        title="Status"
        options={statusOptions(type)}
        selected={filters.status}
        onApply={(status) =>
          setFilters({ status })
        }
        onClose={() => setOpenSheet(null)}
      />

      {/* Date Filter */}

      <DateRangeSheet
        visible={openSheet === 'date'}
        title={
          type === 'FOUND'
            ? 'Date found'
            : 'Date lost'
        }
        value={{
          from: filters.from,
          to: filters.to,
        }}
        onApply={({ from, to }) =>
          setFilters({ from, to })
        }
        onClose={() => setOpenSheet(null)}
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

// Styles

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.page,
  },

  themeButton: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.muted,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: screenMargin.list,
    marginTop: 12,
    minHeight: 44,
  },

  controls: {
    paddingHorizontal: screenMargin.list,
    paddingTop: spacing.md,
    gap: spacing.md,
  },

  chips: {
    gap: spacing.xs,
    alignItems: 'center',
    paddingBottom: spacing.xxs,
  },

  clear: {
    paddingHorizontal: spacing.xs,
  },

  listContent: {
    flexGrow: 1,
    padding: screenMargin.list,
  },

  fabSpace: {
    paddingBottom: sizes.fab + spacing.xxl,
  },

  separator: {
    height: spacing.sm,
  },
});