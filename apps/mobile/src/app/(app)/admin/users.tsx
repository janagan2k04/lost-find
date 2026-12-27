import { FACULTY_OPTIONS, type FacultyOption } from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EmptyState,
  ErrorState,
  FilterChip,
  Header,
  LoadingState,
  MultiSelectSheet,
  OfflineBanner,
  SearchInput,
  UserCard,
} from '@/components';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { flattenPages, useAdminUsers, useCurrentUser } from '@/queries';
import { colors, screenMargin, spacing } from '@/theme';
import { isOffline } from '@/utils/errors';

const facultyOptions = FACULTY_OPTIONS.map((f) => ({ value: f, label: f }));

/**
 * `/admin/users` — Users, admin only: everyone who has signed in.
 * Search covers name, email and registration number; the Faculty chip filters by faculty.
 */
export default function ManageUsers() {
  const me = useCurrentUser();
  const [search, setSearch] = useState('');
  const [faculty, setFaculty] = useState<FacultyOption[]>([]);
  const [facultySheet, setFacultySheet] = useState(false);

  const q = useDebouncedValue(search.trim());
  const list = useAdminUsers({ ...(q && { q }), ...(faculty.length && { faculty }) });
  const users = flattenPages(list.data);
  const filtered = !!q || faculty.length > 0;

  const header = <Header title="Users" onBack={() => router.back()} />;

  // Reached only by a deep link for anyone else; the API answers 403 for them anyway.
  if (me.role !== 'ADMIN') {
    return (
      <SafeAreaView style={styles.root} edges={['bottom']}>
        {header}
        <ErrorState message="Only the admin can see users." />
      </SafeAreaView>
    );
  }

  const renderEmpty = () => {
    if (list.isPending) return <LoadingState />;
    if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
    if (filtered) {
      return (
        <EmptyState
          icon="search"
          title="No users found"
          message="Try another name, email or registration number, or clear the faculty filter."
        />
      );
    }
    return (
      <EmptyState
        icon="users"
        title="No users yet"
        message="People appear here after their first sign-in."
      />
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      {header}
      {list.data && isOffline(list.error) && <OfflineBanner />}
      <View style={styles.controls}>
        <SearchInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, email or registration number"
        />
        <View style={styles.chips}>
          <FilterChip
            label="Faculty"
            count={faculty.length}
            onPress={() => setFacultySheet(true)}
          />
        </View>
      </View>

      <FlatList
        data={users}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => <UserCard user={item} />}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          list.isFetchingNextPage ? <ActivityIndicator color={colors.brand.primary} /> : null
        }
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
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

      <MultiSelectSheet
        visible={facultySheet}
        title="Faculty"
        options={facultyOptions}
        selected={faculty}
        onApply={setFaculty}
        onClose={() => setFacultySheet(false)}
      />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  controls: { paddingHorizontal: screenMargin.list, paddingTop: spacing.md, gap: spacing.md },
  chips: { flexDirection: 'row' },
  content: { flexGrow: 1, padding: screenMargin.list },
  separator: { height: spacing.sm },
});
