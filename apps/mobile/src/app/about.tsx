import { router } from 'expo-router';
import { Header, Screen, TextDocument } from '@/components';
import { documentsUpdated, aboutSections } from '@/content/documents';

/**
 * `/about` — About — Lost Find, how it works and where to get help.
 * Opened from Profile.
 */
export default function AboutScreen() {
  return (
    <Screen scroll header={<Header title="About" onBack={() => router.back()} />}>
      <TextDocument sections={aboutSections} footnote={documentsUpdated} />
    </Screen>
  );
}
