import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Logo } from './Logo';

/**
 * Shown right after the native splash while the app works out who is signed in.
 * Light-blue fade, the Welcome logo in the centre, a spinning ring below it, and the
 * Welcome wave with the app version at the bottom.
 */
export function LaunchScreen() {
  const insets = useSafeAreaInsets();
  const version = Constants.expoConfig?.version;

  return (
    <View style={styles.root}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="launchSky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg.launch} />
            <Stop offset="0.6" stopColor={colors.bg.page} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#launchSky)" />
      </Svg>

      {/* Equal flex space above and below keeps the logo in the middle of the screen. */}
      <View style={styles.flex} />
      <Logo size="welcome" layout="stacked" />
      <View style={[styles.flex, styles.loaderArea]}>
        <Spinner />
      </View>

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
        <View style={{ paddingBottom: insets.bottom + spacing.md }}>
          {version && (
            <AppText variant="body" color="placeholder" align="center">
              {`Version ${version}`}
            </AppText>
          )}
        </View>
      </View>
    </View>
  );
}

/** Faint navy ring with an amber quarter arc that turns once a second. */
function Spinner() {
  // Created once; kept in state because the React Compiler doesn't allow reading refs in render.
  const [turn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [turn]);

  const size = sizes.launchLoader;
  const stroke = sizes.launchLoaderStroke;
  const r = (size - stroke) / 2;
  const c = size / 2;
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.View
      style={{ transform: [{ rotate }] }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      <Svg width={size} height={size}>
        <Circle
          cx={c}
          cy={c}
          r={r}
          stroke={colors.brand.primary}
          strokeOpacity={0.12}
          strokeWidth={stroke}
          fill="none"
        />
        {/* From 12 o'clock to 3 o'clock. */}
        <Path
          d={`M${c} ${c - r} A${r} ${r} 0 0 1 ${c + r} ${c}`}
          stroke={colors.brand.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', backgroundColor: colors.bg.page },
  flex: { flex: 1 },
  loaderArea: { paddingTop: spacing.xxl * 2 },
  bottom: { alignSelf: 'stretch', backgroundColor: colors.bg.surface },
  // The wave sits on top of the white band, like on Welcome.
  wave: { position: 'absolute', top: -sizes.welcomeWave + spacing.xs, left: 0, right: 0 },
});
