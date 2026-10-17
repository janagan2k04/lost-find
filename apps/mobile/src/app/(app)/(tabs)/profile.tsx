import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { api } from '@/api';
import { AppText, Avatar, Card, ListRow, LogoHeader, RoleBadge } from '@/components';
import { useCurrentUser, usePendingCount, useSignOut } from '@/queries';
import { colors, screenMargin, spacing } from '@/theme';

/**
 * Profile tab, in three variants chosen by the role on GET /me:
 *   student        Change Password, Settings, About, Log Out
 *   faculty admin  role badge, Administration: Pending Registrations
 *   super admin    as above, plus Manage Users
 *
 * The Administration card is only navigation; the API checks the role on every admin call.
 */
export default function ProfileTab() {
  const me = useCurrentUser();
  const signOut = useSignOut();
  const [signingOut, setSigningOut] = useState(false);

  const isAdmin = me.role !== 'STUDENT';
  const isSuperAdmin = me.role === 'SUPER_ADMIN';
  const pending = usePendingCount(isAdmin);

  // The super admin is also the faculty admin of their own faculty, so they get both badges.
  const facultyAdminLabel = `Faculty Admin - ${me.faculty}`;

  const onLogOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <View style={styles.root}>
      <LogoHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.identity}>
          <Avatar
            fullName={me.fullName}
            photoUrl={me.photoUrl}
            size="lg"
            badge={{
              icon: 'pencil',
              onPress: () => router.push('/profile/edit'),
              accessibilityLabel: 'Edit profile',
            }}
          />
          <AppText variant="screenTitle" align="center">
            {me.fullName}
          </AppText>
          <AppText variant="body" color="secondary" align="center">
            {me.email}
          </AppText>
          {isAdmin && (
            <View style={styles.badges}>
              {isSuperAdmin && <RoleBadge label="Super Admin" />}
              <RoleBadge label={facultyAdminLabel} />
            </View>
          )}
        </View>

        {isAdmin && (
          <View style={styles.section}>
            <AppText variant="field">Administration</AppText>
            <Card padding="none">
              <ListRow
                icon="user-check"
                label="Pending Registrations"
                // Hidden while loading or when nothing is waiting.
                count={pending.data ? pending.data : undefined}
                onPress={() => router.push('/admin/registrations')}
                divider={isSuperAdmin}
              />
              {isSuperAdmin && (
                <ListRow
                  icon="users"
                  label="Manage Users"
                  onPress={() => router.push('/admin/users')}
                />
              )}
            </Card>
          </View>
        )}

        <View style={styles.section}>
          {/* The student profile has no section titles; the admin ones label this "Account". */}
          {isAdmin && <AppText variant="field">Account</AppText>}
          <Card padding="none">
            <ListRow
              icon="lock"
              label="Change Password"
              // Asgardeo owns passwords: this opens its My Account page.
              onPress={() => void api.auth.openAccountPage()}
              divider
            />
            <ListRow
              icon="settings"
              label="Settings"
              onPress={() => router.push('/settings')}
              divider
            />
            <ListRow icon="circle-help" label="About" onPress={() => router.push('/about')} />
          </Card>
        </View>

        <Card padding="none">
          <ListRow
            icon="log-out"
            label={signingOut ? 'Logging out…' : 'Log Out'}
            tone="danger"
            onPress={signingOut ? undefined : onLogOut}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  content: { padding: screenMargin.list, paddingTop: spacing.xl, gap: spacing.md },
  identity: { alignItems: 'center', gap: spacing.xxs, marginBottom: spacing.xs },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  section: { gap: spacing.xs },
});
