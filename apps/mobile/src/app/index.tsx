import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Button, ErrorState, LaunchScreen, Logo, Screen } from '@/components';
import { useSession } from '@/queries';
import { colors, screenMargin, sizes, spacing } from '@/theme';

/**
 * `/` — the gate every launch passes through.
 *   signed out          → Welcome
 *   approved            → Home
 *   not approved (yet)  → /account-status (waiting, rejected, not registered)
 */
export default function Index() {
  const session = useSession();

  switch (session.status) {
    case 'loading':
      return <LaunchScreen />;
    case 'ready':
      return <Redirect href="/home" />;
    case 'blocked':
      return <Redirect href="/account-status" />;
    case 'error':
      // e.g. offline at launch with nothing cached yet.
      return (
        <Screen>
          <ErrorState error={session.error} onRetry={session.refetch} />
        </Screen>
      );
    case 'signedOut':
      return <Welcome />;
  }
}

/**
 * Welcome: logo over a light-blue fade, the campus photo, an amber wave, then Sign In
 * (our Login screen) and Register.
 */
function Welcome() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      {/* Top: light-blue fade behind the logo. */}
      <View style={[styles.top, { paddingTop: insets.top + spacing.xxl }]}>
        <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.bg.info} />
              <Stop offset="1" stopColor={colors.bg.surface} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#sky)" />
        </Svg>
        <Logo size="welcome" layout="stacked" />
      </View>

      {/* Middle: the campus photo, fading in from the white above. */}
      <View style={styles.photo}>
        <Image
          source={require('../../assets/images/campus.jpg')}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          accessibilityLabel="University of Colombo College House"
        />
        {/* Explicit pixel height: the Svg ignores a percentage height given through `style`. */}
        <Svg style={styles.fade} width="100%" height={sizes.welcomeFade}>
          <Defs>
            <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.bg.surface} stopOpacity="1" />
              <Stop offset="1" stopColor={colors.bg.surface} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#fade)" />
        </Svg>
      </View>

      {/* Bottom: amber wave, then the two buttons on white. */}
      <View style={styles.bottom}>
        <Svg
          style={styles.wave}
          viewBox="0 0 412 56"
          preserveAspectRatio="none"
          width="100%"
          height={sizes.welcomeWave}
        >
          <Path d="M0 18 C110 -6 230 44 412 8 L412 56 L0 56 Z" fill={colors.brand.accentSoft} />
          <Path d="M0 34 C120 10 240 58 412 24 L412 56 L0 56 Z" fill={colors.bg.surface} />
        </Svg>
        <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.lg }]}>
          <Button
            label="Sign In"
            size="large"
            leadingIcon="log-in"
            onPress={() => router.push('/login')}
          />
          <Button
            label="Register"
            size="large"
            variant="outline"
            leadingIcon="user"
            onPress={() => router.push('/register')}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.surface },
  top: { alignItems: 'center', paddingBottom: spacing.lg },
  photo: { flex: 1, overflow: 'hidden' },
  fade: { position: 'absolute', top: 0, left: 0 },
  bottom: { backgroundColor: colors.bg.surface },
  // The wave overlaps the bottom of the photo.
  wave: { position: 'absolute', top: -sizes.welcomeWave + spacing.xs, left: 0, right: 0 },
  actions: { paddingHorizontal: screenMargin.form + spacing.md, gap: spacing.md },
});
