import type { TextStyle } from 'react-native';

/**
 * Text styles from the Design System "Typography" section. Inter throughout.
 *
 * On Android the weight is chosen by font family name (one file per weight);
 * `fontWeight: 'bold'` alone would fall back to a synthetic bold.
 */
export const fonts = {
  regular: 'Inter_400Regular',
  bold: 'Inter_700Bold',
} as const;

/** Builds a text style with a default line height of 1.3 × the font size. */
const t = (
  fontFamily: string,
  fontSize: number,
  lineHeight = Math.round(fontSize * 1.3),
): TextStyle => ({ fontFamily, fontSize, lineHeight });

export const textStyles = {
  displayAppName: t(fonts.bold, 52), // app name on the welcome screen
  displayMedium: t(fonts.bold, 40), // app name on the login sheet (Asgardeo branding)
  displayLarge: t(fonts.bold, 36), // app name in the logo block on tab screens
  h1: t(fonts.bold, 24), // card and sheet headings, dialog titles
  screenTitle: t(fonts.bold, 19), // centred title in the header bar
  cardTitle: t(fonts.bold, 16), // item name on list cards
  buttonLarge: t(fonts.bold, 16), // buttons on the welcome screen
  button: t(fonts.bold, 13.5), // primary buttons
  labelLarge: t(fonts.bold, 14), // active tab, text links, Log Out
  field: t(fonts.bold, 13), // form field labels
  badge: t(fonts.bold, 12), // status badges, active nav label
  bodyLarge: t(fonts.regular, 14), // subtitles, filter chips, list rows
  body: t(fonts.regular, 12), // card details, descriptions, nav labels
  input: t(fonts.regular, 11), // input values and placeholders
  helper: t(fonts.regular, 9.5), // helper text and hints
  counter: t(fonts.regular, 9), // character counters
  taglineLarge: t(fonts.regular, 18), // "University of Colombo" on the welcome screen
  taglineMedium: t(fonts.regular, 16), // "University of Colombo" on the login sheet
  tagline: t(fonts.regular, 15), // "University of Colombo" in the logo block
} as const;

export type TextVariant = keyof typeof textStyles;
