import { FACULTY_OPTIONS, type AdminUser, type FacultyOption } from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppText,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterChip,
  Header,
  LoadingState,
  MultiSelectSheet,
  OfflineBanner,
  SearchInput,
  Tabs,
  UserCard,
} from '@/components';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { flattenPages, useAdminUsers, useCurrentUser, useRoleChange } from '@/queries';
import { colors, screenMargin, spacing } from '@/theme';
import { errorMessage, isOffline } from '@/utils/errors';

type UserTab = 'STUDENT' | 'FACULTY_ADMIN';

const tabItems: { key: UserTab; label: string }[] = [
  { key: 'STUDENT', label: 'Students' },
  { key: 'FACULTY_ADMIN', label: 'Faculty Admins' },
];
const facultyOptions = FACULTY_OPTIONS.map((f) => ({ value: f, label: f }));

/**
 * `/admin/users` — Manage Users, super admin only.
 *   Students tab: Promote, after a confirmation
 *   Faculty Admins tab: Revoke, after a confirmation
 * Search covers name, email and registration number; the Faculty chip filters by faculty.
 */
export default function ManageUsers() {
  const me = useCurrentUser();
  const [tab, setTab] = useState<UserTab>('STUDENT');
  const [search, setSearch] = useState('');
  const [faculty, setFaculty] = useState<FacultyOption[]>([]);
  const [facultySheet, setFacultySheet] = useState(false);
  const [target, setTarget] = useState<AdminUser | null>(null);

  const q = useDebouncedValue(search.trim());
  const list = useAdminUsers({
    role: tab,
    ...(q && { q }),
    ...(faculty.length && { faculty }),
  });
  const { promote, revoke } = useRoleChange();
  const users = flattenPages(list.data);
  const filtered = !!q || faculty.length > 0;
  const actionError = promote.error ?? revoke.error;

  const header = <Header title="Manage Users" onBack={() => router.back()} />;

  // Reached only by a deep link for anyone else; the API answers 403 for them anyway.
  if (me.role !== 'SUPER_ADMIN') {
    return (
      <SafeAreaView style={styles.root} edges={['bottom']}>
        {header}
        <ErrorState message="Only the super admin can manage users." />
      </SafeAreaView>
    );
  }

  const isPromote = tab === 'STUDENT';
  const mutation = isPromote ? promote : revoke;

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
        title={isPromote ? 'No students yet' : 'No faculty admins yet'}
        message={
          isPromote
            ? 'Approved students will appear here.'
            : 'Promote a student from the Students tab to make them a faculty admin.'
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      {header}
      {list.data && isOffline(list.error) && <OfflineBanner />}
      <View style={styles.controls}>
        <Tabs items={tabItems} value={tab} onChange={setTab} />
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
        {actionError && (
          <AppText variant="body" color="danger" accessibilityLiveRegion="polite">
            {errorMessage(actionError)}
          </AppText>
        )}
      </View>

      <FlatList
        data={users}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => (
          <UserCard
            user={item}
            action={isPromote ? 'promote' : 'revoke'}
            onAction={() => setTarget(item)}
          />
        )}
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

      <ConfirmDialog
        visible={target !== null}
        icon={isPromote ? 'shield-check' : 'user-minus'}
        tone={isPromote ? 'info' : 'danger'}
        title={isPromote ? 'Promote to Faculty Admin?' : 'Revoke admin access?'}
        message={
          isPromote
            ? `${target?.fullName} will be able to approve student registrations for ${target?.faculty}.`
            : `${target?.fullName} will go back to a student account and lose admin access for ${target?.faculty}.`
        }
        confirmLabel={isPromote ? 'Promote' : 'Revoke'}
        loading={mutation.isPending}
        onCancel={() => setTarget(null)}
        onConfirm={() => {
          if (target) mutation.mutate(target.id, { onSettled: () => setTarget(null) });
        }}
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
