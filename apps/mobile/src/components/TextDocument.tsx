import { Linking, StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { AppText } from './AppText';

export type DocumentSection = {
  heading: string;
  paragraphs: string[];
  /** Tappable links under the paragraphs; each opens in the browser or mail app. */
  links?: { label: string; url: string }[];
};

type TextDocumentProps = {
  /** Shown under the sections, e.g. "Last updated 12 Oct 2026". */
  footnote?: string;
  sections: DocumentSection[];
};

/** Headings and paragraphs for About, Terms and Conditions and Privacy Policy. */
export function TextDocument({ sections, footnote }: TextDocumentProps) {
  return (
    <View style={styles.doc}>
      {sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {section.heading}
          </AppText>
          {section.paragraphs.map((p) => (
            <AppText key={p} variant="bodyLarge" color="secondary">
              {p}
            </AppText>
          ))}
          {section.links?.map((link) => (
            <AppText
              key={link.url}
              variant="labelLarge"
              color="link"
              accessibilityRole="link"
              onPress={() => void Linking.openURL(link.url)}
            >
              {link.label}
            </AppText>
          ))}
        </View>
      ))}
      {footnote && (
        <AppText variant="body" color="placeholder">
          {footnote}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  doc: { gap: spacing.lg },
  section: { gap: spacing.xs },
});
