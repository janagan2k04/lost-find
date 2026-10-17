import { router } from 'expo-router';
import { Header, Screen, TextDocument } from '@/components';
import { documentsUpdated, privacySections } from '@/content/documents';

/**
 * `/privacy` — Privacy Policy — what Lost Find stores and who can see it.
 * Reachable before sign-in, from Register, as well as from Settings / Profile.
 */
export default function PrivacyScreen() {
  return (
    <Screen scroll header={<Header title="Privacy Policy" onBack={() => router.back()} />}>
      <TextDocument sections={privacySections} footnote={documentsUpdated} />
    </Screen>
  );
}
