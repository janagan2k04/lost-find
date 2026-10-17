/**
 * Spacing, radius, component sizes and elevation.
 * Lay screens out with these values and flexbox, not with pixel positions copied from the SVGs.
 */

/** Spacing scale: 2xs 4 · xs 8 · sm 12 · md 16 · lg 20 · xl 26 · 2xl 32. */
export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 26, xxl: 32 } as const;

/** Side margin: 26 on form screens, 16 on list screens. */
export const screenMargin = { form: spacing.xl, list: spacing.md } as const;

/** md for inputs, lg for cards, xl for the login sheet, full for pills and badges. */
export const radius = { sm: 6, md: 7.5, lg: 12, xl: 28, full: 999 } as const;

/** Fixed component sizes, measured from the UI files. */
export const sizes = {
  button: 44,
  buttonLarge: 48,
  buttonSmall: 32,
  input: 40,
  textarea: 72,
  filterChip: 36,
  bottomNav: 80,
  navPill: { width: 60, height: 30 },
  headerBar: 56, // back arrow + title bar on stack screens (plus the status bar inset)
  logoMark: 60, // magnifier in the logo block on tab screens
  emptyIcon: 72,
  toggleWidth: 40,
  toggleHeight: 22,
  toggleKnob: 18,
  thumbnail: 108,
  photoTile: 80, // tile height; five tiles share the row width
  countPill: 20,
  roleBadge: 24,
  badge: 28,
  dialogWidth: 348,
  dialogIcon: 48,
  avatar: { sm: 40, lg: 88 },
  radio: 20,
  checkbox: 20,
  tabIndicator: 3,
  hairline: 1,
  borderStrong: 1.5, // outline and danger buttons
  unreadDot: 6,
  icon: { xs: 14, sm: 16, md: 18, lg: 20, xl: 22, default: 24 },
  fab: 56, // floating "+" on My Posts
  detailPhoto: 210, // photo area on the item details screens
  carouselDot: 6, // page dots under the detail photos
  welcomeWave: 56, // amber wave above the buttons on Welcome
  welcomeFade: 96, // white-to-clear fade at the top of the campus photo
  launchLoader: 32, // spinning ring under the logo on the launch screen
  launchLoaderStroke: 4,
} as const;

/**
 * "Elevation/Header" and "Elevation/Nav": a 10 px navy fade at 8% opacity,
 * matching the design's gradients. `boxShadow` needs the New Architecture.
 */
export const elevation = {
  header: { boxShadow: '0px 4px 10px rgba(10, 26, 79, 0.08)' },
  nav: { boxShadow: '0px -4px 10px rgba(10, 26, 79, 0.08)' },
  dialog: { boxShadow: '0px 8px 24px rgba(11, 15, 26, 0.16)' },
} as const;

/** Opacity used for disabled controls and pressed feedback. */
export const opacity = { disabled: 0.5, pressed: 0.7 } as const;
