import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { colors, elevation, sizes, spacing, type TextVariant } from '@/theme';
import { AppText } from './AppText';

type LogoProps = {
  /** welcome = 52 px name; login = 40 px over the sign-in card; block = 36 px in tab headers. */
  size?: 'welcome' | 'login' | 'block';
  /** row = mark beside the name (tab screens); stacked = mark above, centred. */
  layout?: 'row' | 'stacked';
};

const nameVariants: Record<NonNullable<LogoProps['size']>, TextVariant> = {
  welcome: 'displayAppName',
  login: 'displayMedium',
  block: 'displayLarge',
};
const taglineVariants: Record<NonNullable<LogoProps['size']>, TextVariant> = {
  welcome: 'taglineLarge',
  login: 'taglineMedium',
  block: 'tagline',
};
// The mark grows with the name beside it.
const markScale: Record<NonNullable<LogoProps['size']>, number> = {
  welcome: 1.4,
  login: 1.1,
  block: 1,
};

/** Magnifier mark + "Lost Find" (Find in amber) + "University of Colombo". */
export function Logo({ size = 'block', layout = 'row' }: LogoProps) {
  const stacked = layout === 'stacked';
  const nameVariant = nameVariants[size];
  const taglineVariant = taglineVariants[size];
  const mark = sizes.logoMark * markScale[size];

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
