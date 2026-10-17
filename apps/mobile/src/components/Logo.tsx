import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { colors, elevation, sizes, spacing, type TextVariant } from '@/theme';
import { AppText } from './AppText';

type LogoProps = {
  /** welcome = 52 px name; block = 36 px name in the tab-screen header. */
  size?: 'welcome' | 'block';
  /** row = mark beside the name (tab screens); stacked = mark above, centred. */
  layout?: 'row' | 'stacked';
};

/** Magnifier mark + "Lost Find" (Find in amber) + "University of Colombo". */
export function Logo({ size = 'block', layout = 'row' }: LogoProps) {
  const stacked = layout === 'stacked';
  const nameVariant: TextVariant = size === 'welcome' ? 'displayAppName' : 'displayLarge';
  const taglineVariant: TextVariant = size === 'welcome' ? 'taglineLarge' : 'tagline';
  const mark = size === 'welcome' ? sizes.logoMark * 1.4 : sizes.logoMark;

  return (
    <View
      style={stacked ? styles.stacked : styles.row}
      accessibilityRole="header"
      accessibilityLabel="Lost Find, University of Colombo"
    >
      <LogoMark size={mark} />
      <View style={stacked && styles.centred}>
        <AppText variant={nameVariant}>
          Lost{' '}
          <AppText variant={nameVariant} color="accent">
            Find
          </AppText>
        </AppText>
        <AppText variant={taglineVariant} color="secondary">
          University of Colombo
        </AppText>
      </View>
    </View>
  );
}

/** The magnifier: navy ring and handle with an amber arc inside. */
export function LogoMark({ size = sizes.logoMark }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Circle cx={26} cy={26} r={20} stroke={colors.brand.primary} strokeWidth={8} fill="none" />
      <Line
        x1={41}
        y1={41}
        x2={55}
        y2={55}
        stroke={colors.brand.primary}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <Path
        d="M22 16a12 12 0 0 0 0 20"
        stroke={colors.brand.accent}
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** White logo block at the top of the tab screens (Home, Notifications, Profile). */
export function LogoHeader() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
      <Logo />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stacked: { alignItems: 'center', gap: spacing.xs },
  centred: { alignItems: 'center' },
  header: {
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    paddingBottom: spacing.lg,
    zIndex: 1,
    ...elevation.header,
  },
});
