import { ROLES, type Role } from '@lostfind/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api, ApiError } from '@/api';
import {
  mockControls,
  resetDb,
  useMockControls,
  type MockAccountState,
  type MockSignInRefusal,
} from '@/api/mock';
import { AppText, Button, Card, ListRow, Select, Tabs } from '@/components';
import { queryClient } from '@/lib/queryClient';
import { spacing } from '@/theme';
import { GallerySection } from './GallerySection';

/**
 * Gallery section 7: the mock API dev switcher and a smoke test that calls the client.
 * Changing a control refetches every query (the root layout subscribes), so open screens
 * update straight away.
 */

const roleLabels: Record<Role, string> = {
  STUDENT: 'Student',
  FACULTY_ADMIN: 'Faculty Admin',
  SUPER_ADMIN: 'Super Admin',
};

const accountStates: { value: MockAccountState; label: string }[] = [
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PENDING_APPROVAL', label: 'Waiting for approval' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'NOT_REGISTERED', label: 'Not registered' },
];

// Select needs a string value, so "let it through" is stored as 'NONE' here.
const signInRefusals: { value: MockSignInRefusal | 'NONE'; label: string }[] = [
  { value: 'NONE', label: 'Sign-in succeeds' },
  { value: 'INVALID_CREDENTIALS', label: 'Wrong email or password' },
  { value: 'EMAIL_NOT_VERIFIED', label: 'Email not verified' },
  { value: 'ACCOUNT_LOCKED', label: 'Account locked' },
];

export function MockControlsSection() {
  const controls = useMockControls();

  return (
    <GallerySection title="Mock controls">
      <Tabs
        items={ROLES.map((r) => ({ key: r, label: roleLabels[r] }))}
        value={controls.role}
        onChange={(role) => mockControls.set({ role })}
      />
      <Select
        label="Account state (what GET /me returns)"
        value={controls.accountState}
        options={accountStates}
        onChange={(accountState) => mockControls.set({ accountState })}
      />
      <Select
        label="Sign-in (what Asgardeo answers)"
        value={controls.signInRefusal ?? 'NONE'}
        options={signInRefusals}
        onChange={(value) => mockControls.set({ signInRefusal: value === 'NONE' ? null : value })}
      />
      <Card padding="none">
        <ListRow
          icon="log-in"
          label="Signed in"
          toggle={{
            value: controls.signedIn,
            onValueChange: (signedIn) => mockControls.set({ signedIn }),
          }}
          divider
        />
        <ListRow
          icon="file-text"
          label="Empty lists"
          toggle={{
            value: controls.forceEmpty,
            onValueChange: (forceEmpty) => mockControls.set({ forceEmpty }),
          }}
          divider
        />
        <ListRow
          icon="triangle-alert"
          label="Server error"
          toggle={{
            value: controls.forceError,
            onValueChange: (forceError) => mockControls.set({ forceError }),
          }}
          divider
        />
        <ListRow
          icon="wifi-off"
          label="Offline"
          toggle={{
            value: controls.offline,
            onValueChange: (offline) => mockControls.set({ offline }),
          }}
        />
      </Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button label="Reset controls" variant="outline" onPress={mockControls.reset} />
        </View>
        <View style={styles.flex}>
          <Button
            label="Reset data"
            variant="outline"
            onPress={() => {
              resetDb();
              void queryClient.invalidateQueries();
            }}
          />
        </View>
      </View>
    </GallerySection>
  );
}

/** Calls the mock client and shows the result, so each control's effect is visible. */
export function MockSmokeTestSection() {
  const controls = useMockControls();
  const posts = useQuery({
    queryKey: ['smoke', 'posts', controls],
    queryFn: () => api.posts.list({ type: 'FOUND' }),
    retry: false,
  });
  const me = useQuery({
    queryKey: ['smoke', 'me', controls],
    queryFn: () => api.me.get(),
    retry: false,
  });
  const [contact, setContact] = useState<string | null>(null);
  const first = posts.data?.items[0];

  const describe = (error: unknown) =>
    error instanceof ApiError ? `${error.status} ${error.code}: ${error.message}` : String(error);

  return (
    <GallerySection title="Mock smoke test">
      <Card>
        <View style={styles.gap}>
          <AppText variant="field">GET /me</AppText>
          <AppText variant="body" color={me.isError ? 'danger' : 'secondary'}>
            {me.isPending
              ? 'Loading…'
              : me.isError
                ? describe(me.error)
                : `${me.data.fullName} · ${me.data.role} · ${me.data.status}`}
          </AppText>
          <AppText variant="field">GET /posts?type=FOUND</AppText>
          <AppText variant="body" color={posts.isError ? 'danger' : 'secondary'}>
            {posts.isPending
              ? 'Loading…'
              : posts.isError
                ? describe(posts.error)
                : `${posts.data.items.length} items on page 1 · next cursor: ${posts.data.nextCursor ?? 'none'} · first: ${first?.title ?? '—'}`}
          </AppText>
          {first && (
            <>
              <AppText variant="body" color="secondary">
                {`Has contactNumber in the list response: ${'contactNumber' in first ? 'YES (bug)' : 'no'}`}
              </AppText>
              <Button
                label={contact ? `Contact: ${contact}` : 'Reveal contact of the first post'}
                leadingIcon="phone"
                onPress={async () => {
                  try {
                    setContact((await api.posts.revealContact(first.id)).contactNumber);
                  } catch (e) {
                    setContact(describe(e));
                  }
                }}
              />
            </>
          )}
        </View>
      </Card>
    </GallerySection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  gap: { gap: spacing.xs },
});
