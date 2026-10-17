import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, Header, ListRow, Screen } from '@/components';
import { useCurrentUser, useUpdateMe } from '@/queries';
import { spacing } from '@/theme';
import { errorMessage } from '@/utils/errors';

/**
 * `/settings`: push notifications toggle, app version, Terms and Privacy Policy.
 * Real push is optional for version 1; until then the toggle saves the preference.
 */
export default function Settings() {
  const me = useCurrentUser();
  const updateMe = useUpdateMe();

  // Show the new value while the request runs; the cached profile updates when it succeeds.
  const pushEnabled = updateMe.isPending
    ? (updateMe.variables?.pushEnabled ?? me.pushEnabled)
    : me.pushEnabled;

  return (
    <Screen variant="list" scroll header={<Header title="Settings" onBack={() => router.back()} />}>
      <View style={styles.page}>
        <View style={styles.section}>
          <AppText variant="field">Notifications</AppText>
          <Card padding="none">
            <ListRow
              label="Push notifications"
              toggle={{
                value: pushEnabled,
                onValueChange: (value) => updateMe.mutate({ pushEnabled: value }),
              }}
            />
          </Card>
          {updateMe.isError && (
            <AppText variant="body" color="danger" accessibilityLiveRegion="polite">
              {errorMessage(updateMe.error)}
            </AppText>
          )}
        </View>

        <View style={styles.section}>
          <AppText variant="field">App Information</AppText>
          <Card padding="none">
            <ListRow label="Version" value={Constants.expoConfig?.version ?? '—'} divider />
            <ListRow label="Terms and Conditions" onPress={() => router.push('/terms')} divider />
            <ListRow label="Privacy Policy" onPress={() => router.push('/privacy')} />
          </Card>
        </View>

        {/* Development builds only: the gallery holds the mock controls (role, states). */}
        {__DEV__ && (
          <View style={styles.section}>
            <AppText variant="field">Developer</AppText>
            <Card padding="none">
              <ListRow
                icon="sliders-horizontal"
                label="Gallery and mock controls"
                onPress={() => router.push('/dev/gallery')}
              />
            </Card>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.lg },
  section: { gap: spacing.xs },
});
