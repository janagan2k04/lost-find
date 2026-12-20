import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Card, ListRow, LogoHeader, RoleBadge } from '@/components';
import { useCurrentUser, useSignOut } from '@/queries';
import { colors, screenMargin, spacing } from '@/theme';

/**
 * Profile tab: Settings, About and Log Out. The admin also gets a role badge and the
 * Administration card, which is only navigation; the API checks the role on every admin call.
 */
export default function ProfileTab() {
  const me = useCurrentUser();
  const signOut = useSignOut();
  const [signingOut, setSigningOut] = useState(false);

  const isAdmin = me.role === 'ADMIN';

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
          {isAdmin && <RoleBadge label="Admin" />}
        </View>

        {isAdmin && (
          <View style={styles.section}>
            <AppText variant="field">Administration</AppText>
            <Card padding="none">
              <ListRow icon="users" label="Users" onPress={() => router.push('/admin/users')} />
            </Card>
          </View>
        )}

        <View style={styles.section}>
          {/* The student profile has no section titles; the admin ones label this "Account". */}
          {isAdmin && <AppText variant="field">Account</AppText>}
          <Card padding="none">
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
  section: { gap: spacing.xs },
});
