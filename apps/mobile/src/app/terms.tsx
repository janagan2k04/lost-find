import { router } from 'expo-router';
import { Header, Screen, TextDocument } from '@/components';
import { documentsUpdated, termsSections } from '@/content/documents';

/**
 * `/terms` — Terms and Conditions — the rules for using Lost Find.
 * Reachable before sign-in, from Register, as well as from Settings / Profile.
 */
export default function TermsScreen() {
  return (
    <Screen scroll header={<Header title="Terms and Conditions" onBack={() => router.back()} />}>
      <TextDocument sections={termsSections} footnote={documentsUpdated} />
    </Screen>
  );
}
