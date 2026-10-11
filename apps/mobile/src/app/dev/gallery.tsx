import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components';
import {
  ButtonSection,
  CardSection,
  DialogAndStateSection,
  DisplaySection,
  FormSection,
  NavigationSection,
} from '@/dev/ComponentSections';
import { MockControlsSection, MockSmokeTestSection } from '@/dev/MockPanel';
import {
  ColourSection,
  ElevationSection,
  IconSection,
  SpacingSection,
  TypographySection,
} from '@/dev/TokenSections';
import { colors, screenMargin } from '@/theme';

/**
 * Component gallery (development builds only). Sections follow the order of
 * `UIs/Design System Docs (3).png`, so the two can be compared side by side.
 */
export default function Gallery() {
  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <Header title="Component Gallery" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ColourSection />
        <TypographySection />
        <SpacingSection />
        <ElevationSection />
        <IconSection />
        <ButtonSection />
        <FormSection />
        <DisplaySection />
        <NavigationSection />
        <CardSection />
        <DialogAndStateSection />
        <MockControlsSection />
        <MockSmokeTestSection />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.page },
  content: { paddingHorizontal: screenMargin.list },
});
