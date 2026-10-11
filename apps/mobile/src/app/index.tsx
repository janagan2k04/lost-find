import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Logo, Screen } from '@/components';
import { spacing } from '@/theme';

/**
 * Phase 0 start screen: the logo and a way into the component gallery.
 * Phase U replaces this with the Welcome screen (01-welcome.svg).
 */
export default function Index() {
  return (
    <Screen>
      <View style={styles.center}>
        <Logo size="welcome" />
        <AppText variant="bodyLarge" color="secondary" align="center">
          Phase 0 — design system and mock API
        </AppText>
        {__DEV__ && (
          <Button
            label="Open gallery"
            trailingIcon="arrow-right"
            size="large"
            onPress={() => router.push('/dev/gallery')}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.xl },
});
