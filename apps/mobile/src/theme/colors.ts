/**
 * Colour tokens.
 *
 * `palette` holds the primitives. Screens and components must use the semantic `colors`
 * tokens, never the primitives or raw hex values, so the palette can change in one place.
 */
export const palette = {
  navy900: '#0A1A4F',
  ink900: '#0B0F1A',
  amber500: '#FDB022',
  amber200: '#F8D58A',
  blue500: '#1877F2',
  blue300: '#8EC5F7',
  blue100: '#DCEBF8',
  blue50: '#EAF4FE',
  red600: '#DC2626',
  red500: '#E11D48',
  red100: '#FEE2E2',
  green700: '#15803D',
  green100: '#DCFCE7',
  gray700: '#344054',
  gray600: '#4B5563',
  gray500: '#6B7280',
  gray300: '#D0D5DD',
  gray200: '#E5E7EB',
  gray100: '#ECEEF3',
  gray50: '#FBFCFE',
  white: '#FFFFFF',
} as const;

export const colors = {
  brand: {
    primary: palette.navy900,
    accent: palette.amber500,
    accentSoft: palette.amber200,
  },
  bg: {
    page: palette.gray50,
    surface: palette.white,
    muted: palette.gray100,
    info: palette.blue50,
    launch: palette.blue100, // top of the launch screen gradient (also the native splash colour)
    success: palette.green100,
    danger: palette.red100,
  },
  text: {
    primary: palette.navy900,
    onAccent: palette.ink900,
    onPrimary: palette.white, // initials on the navy avatar
    secondary: palette.gray600,
    placeholder: palette.gray500,
    link: palette.blue500,
    accent: palette.amber500, // "Find" in the logo
    required: palette.red500,
    success: palette.green700,
    danger: palette.red600,
  },
  border: {
    default: palette.gray300,
    divider: palette.gray200,
    dashed: palette.blue300,
  },
  icon: {
    default: palette.gray700,
    muted: palette.gray500,
    accent: palette.blue500,
    danger: palette.red600,
    success: palette.green700,
    primary: palette.navy900,
    onAccent: palette.ink900,
    onPrimary: palette.white,
  },
  /** ConfirmDialog backdrop: ink900 at 50%. */
  scrim: 'rgba(11, 15, 26, 0.5)',
} as const;

/**
 * Colours used only inside the ItemThumbnail illustrations.
 * They are artwork, not UI colours, so they live apart from the semantic tokens.
 */
export const illustration = {
  bg: {
    wallet: '#EADFD3',
    keys: '#E5E7EB',
    bottle: '#DCE6F2',
    idCard: '#E0E7FF',
    bag: '#E5E7EB',
    calculator: '#F3E7D6',
    headphones: '#EDE9FE',
    glasses: '#ECFDF5',
    neutral: palette.gray100,
  },
  ink: '#1F2937', // dark item body
  inkDeep: '#111827',
  inkSoft: '#374151',
  metal: '#9CA3AF',
  bottleBlue: '#1E3A8A',
  bottleBlueLight: '#3B5BB5',
  cardBlue: palette.blue500,
  cardLine: palette.gray300,
  screenGreen: '#A7F3D0',
  keyAmber: palette.amber500,
  white: palette.white,
} as const;

export type TextColor = keyof typeof colors.text;
export type IconColor = keyof typeof colors.icon;
