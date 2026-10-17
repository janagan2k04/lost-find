import { StyleSheet, View } from 'react-native';
import { AppText, Icon, iconNames } from '@/components';
import {
  colors,
  elevation,
  palette,
  radius,
  sizes,
  spacing,
  textStyles,
  type TextVariant,
} from '@/theme';
import { GallerySection } from './GallerySection';

/**
 * Gallery sections 1–5: colours, typography, spacing and radius, elevation, icons.
 * Everything is read from the theme, so the gallery always shows the real values.
 */

const SAMPLE = 'Lost something? Found something?';

/** One colour swatch with its token name and value. */
function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <View style={styles.swatch}>
      <View style={[styles.swatchColor, { backgroundColor: value }]} />
      <AppText variant="badge" numberOfLines={1}>
        {name}
      </AppText>
      <AppText variant="counter" color="secondary">
        {value}
      </AppText>
    </View>
  );
}

export function ColourSection() {
  // Semantic groups first (what screens use), then the primitives.
  const groups = (['brand', 'bg', 'text', 'border', 'icon'] as const).map((group) => ({
    group,
    entries: Object.entries(colors[group]) as [string, string][],
  }));
  return (
    <GallerySection title="Colours">
      {groups.map(({ group, entries }) => (
        <View key={group} style={styles.groupBlock}>
          <AppText variant="labelLarge" color="secondary">
            {group}
          </AppText>
          <View style={styles.wrap}>
            {entries.map(([name, value]) => (
              <Swatch key={name} name={`${group}/${name}`} value={value} />
            ))}
          </View>
        </View>
      ))}
      <View style={styles.groupBlock}>
        <AppText variant="labelLarge" color="secondary">
          primitives
        </AppText>
        <View style={styles.wrap}>
          {Object.entries(palette).map(([name, value]) => (
            <Swatch key={name} name={name} value={value} />
          ))}
          <Swatch name="scrim" value={colors.scrim} />
        </View>
      </View>
    </GallerySection>
  );
}

export function TypographySection() {
  return (
    <GallerySection title="Typography">
      {(Object.keys(textStyles) as TextVariant[]).map((variant) => {
        const s = textStyles[variant];
        const weight = s.fontFamily?.includes('Bold') ? 'Bold' : 'Regular';
        return (
          <View key={variant} style={styles.typeRow}>
            <AppText variant="counter" color="secondary">
              {`${variant} · Inter ${weight} · ${s.fontSize}px`}
            </AppText>
            <AppText variant={variant} numberOfLines={1}>
              {variant.startsWith('display')
                ? 'Lost Find'
                : variant.startsWith('tagline')
                  ? 'University of Colombo'
                  : SAMPLE}
            </AppText>
          </View>
        );
      })}
    </GallerySection>
  );
}

export function SpacingSection() {
  return (
    <GallerySection title="Spacing and radius">
      <View style={styles.rowBottom}>
        {Object.entries(spacing).map(([name, value]) => (
          <View key={name} style={styles.center}>
            <View style={[styles.spaceBox, { width: value, height: value }]} />
            <AppText variant="badge">{name}</AppText>
            <AppText variant="counter" color="secondary">{`${value}px`}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.wrap}>
        {Object.entries(radius).map(([name, value]) => (
          <View key={name} style={styles.center}>
            <View style={[styles.radiusBox, { borderRadius: value }]} />
            <AppText variant="badge">{name}</AppText>
            <AppText variant="counter" color="secondary">{`${value}px`}</AppText>
          </View>
        ))}
      </View>
    </GallerySection>
  );
}

export function ElevationSection() {
  return (
    <GallerySection title="Elevation">
      <View style={[styles.elevationBox, elevation.header]}>
        <AppText variant="badge">Elevation/Header</AppText>
      </View>
      <View style={[styles.elevationBox, elevation.nav]}>
        <AppText variant="badge">Elevation/Nav</AppText>
      </View>
    </GallerySection>
  );
}

export function IconSection() {
  return (
    <GallerySection title="Icons">
      <View style={styles.wrap}>
        {iconNames.map((name) => (
          <View key={name} style={styles.iconCell}>
            <Icon name={name} />
            <AppText variant="counter" color="secondary" numberOfLines={1}>
              {name}
            </AppText>
          </View>
        ))}
      </View>
    </GallerySection>
  );
}

const styles = StyleSheet.create({
  groupBlock: { gap: spacing.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: { width: sizes.thumbnail, gap: spacing.xxs },
  swatchColor: {
    height: sizes.button,
    borderRadius: radius.sm,
    borderWidth: sizes.hairline,
    borderColor: colors.border.divider,
  },
  typeRow: { gap: spacing.xxs },
  rowBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  center: { alignItems: 'center', gap: spacing.xxs },
  spaceBox: { backgroundColor: colors.brand.accent },
  radiusBox: {
    width: sizes.avatar.lg,
    height: sizes.avatar.sm + spacing.md,
    backgroundColor: colors.bg.info,
    borderWidth: sizes.hairline,
    borderColor: colors.border.dashed,
  },
  elevationBox: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bg.surface,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  iconCell: {
    width: sizes.avatar.lg,
    height: sizes.avatar.lg - spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    borderWidth: sizes.hairline,
    borderColor: colors.border.divider,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.surface,
  },
});
