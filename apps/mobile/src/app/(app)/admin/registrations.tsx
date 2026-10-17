import { FACULTY_OPTIONS, type FacultyOption, type PendingRegistration } from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppText,
  ConfirmDialog,
  DateRangeSheet,
  EmptyState,
  ErrorState,
  FilterChip,
  Header,
  LoadingState,
  MultiSelectSheet,
  OfflineBanner,
  RegistrationCard,
} from '@/components';
import { flattenPages, useCurrentUser, useRegistrationDecision, useRegistrations } from '@/queries';
import { colors, screenMargin, spacing } from '@/theme';
import { errorMessage, isOffline } from '@/utils/errors';

const facultyOptions = FACULTY_OPTIONS.map((f) => ({ value: f, label: f }));

/**
 * `/admin/registrations` — Pending Registrations.
 *   faculty admin: own faculty only, no chips, "Faculty: UCSC"
 *   super admin:   every faculty, Faculty and Date chips
 * Approve has no dialog; Reject asks first.
 */
export default function PendingRegistrations() {
  const me = useCurrentUser();
  const isSuperAdmin = me.role === 'SUPER_ADMIN';

  const [faculty, setFaculty] = useState<FacultyOption[]>([]);
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const [sheet, setSheet] = useState<'faculty' | 'date' | null>(null);
  const [rejecting, setRejecting] = useState<PendingRegistration | null>(null);

  // Only the super admin sends filters; the API scopes a faculty admin to their faculty anyway.
  const query = isSuperAdmin
    ? {
        ...(faculty.length && { faculty }),
        ...(range.from && { from: range.from }),
        ...(range.to && { to: range.to }),
      }
    : {};
  const filtered = isSuperAdmin && (faculty.length > 0 || !!range.from || !!range.to);

  const list = useRegistrations(query);
  const { approve, reject } = useRegistrationDecision();
  const items = flattenPages(list.data);
  const total = list.data?.pages[0]?.total ?? 0;
  const actionError = approve.error ?? reject.error;

  const header = <Header title="Pending Registrations" onBack={() => router.back()} />;

  // Students reach this only by a deep link; the API answers 403 for them anyway.
  if (me.role === 'STUDENT') {
    return (
      <SafeAreaView style={styles.root} edges={['bottom']}>
        {header}
        <ErrorState message="Only faculty admins and the super admin can see registrations." />
      </SafeAreaView>
    );
  }

  const clearFilters = () => {
    setFaculty([]);
    setRange({});
  };

  const scopeLabel = isSuperAdmin
    ? faculty.length === 0
      ? 'All faculties'
      : faculty.length === 1
        ? faculty[0]
        : `${faculty.length} faculties`
    : `Faculty: ${me.faculty}`;

  const renderEmpty = () => {
    if (list.isPending) return <LoadingState />;
    if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
    if (filtered) {
      return (
        <EmptyState
          icon="search"
          title="No registrations match these filters"
          message="Try other faculties or a wider date range."
          action={{ label: 'Clear filters', onPress: clearFilters }}
        />
      );
    }
    return (
      <EmptyState
        icon="user-check"
        title="No pending registrations"
        message={
          isSuperAdmin
            ? 'New student requests will appear here.'
            : 'New student requests from your faculty will appear here.'
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      {header}
      {list.data && isOffline(list.error) && <OfflineBanner />}
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={
          // Hidden on the empty state.
          items.length > 0 || filtered ? (
            <View style={styles.listHead}>
              {isSuperAdmin && (
                <View style={styles.chips}>
                  <FilterChip
                    label="Faculty"
                    count={faculty.length}
                    onPress={() => setSheet('faculty')}
                  />
                  <FilterChip
                    label="Date"
                    count={range.from || range.to ? 1 : 0}
                    onPress={() => setSheet('date')}
                  />
                </View>
              )}
              {/* No count while a new filter loads, rather than a misleading "0". */}
              {!list.isPending && (
                <View style={styles.summary}>
                  <AppText variant="labelLarge">
                    {`${total} pending request${total === 1 ? '' : 's'}`}
                  </AppText>
                  <AppText variant="body" color="secondary">
                    {scopeLabel}
                  </AppText>
                </View>
              )}
              {actionError && (
                <AppText variant="body" color="danger" accessibilityLiveRegion="polite">
                  {errorMessage(actionError)}
                </AppText>
              )}
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <RegistrationCard
            registration={item}
            showFaculty={isSuperAdmin}
            approving={approve.isPending && approve.variables === item.id}
            onApprove={() => approve.mutate(item.id)}
            onReject={() => setRejecting(item)}
          />
        )}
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

      <ConfirmDialog
        visible={rejecting !== null}
        icon="user-x"
        tone="danger"
        title="Reject this registration?"
        message={`${rejecting?.fullName ?? 'The student'} will be told by email that the request was rejected. They can register again.`}
        confirmLabel="Reject"
        loading={reject.isPending}
        onCancel={() => setRejecting(null)}
        onConfirm={() => {
          if (rejecting) reject.mutate(rejecting.id, { onSettled: () => setRejecting(null) });
        }}
      />
      <MultiSelectSheet
        visible={sheet === 'faculty'}
        title="Faculty"
        options={facultyOptions}
        selected={faculty}
        onApply={setFaculty}
        onClose={() => setSheet(null)}
      />
      <DateRangeSheet
        visible={sheet === 'date'}
        title="Date requested"
        value={range}
        onApply={setRange}
        onClose={() => setSheet(null)}
      />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  content: { flexGrow: 1, padding: screenMargin.list },
  listHead: { gap: spacing.md, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', gap: spacing.xs },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  separator: { height: spacing.sm },
});
