import { Redirect, Stack } from 'expo-router';
import { ErrorState, LaunchScreen, Screen } from '@/components';
import { CurrentUserContext, useSession } from '@/queries';
import { colors } from '@/theme';

/**
 * Every screen in the (app) group needs a signed-in user.
 * Anyone else is sent back to `/`, which shows Welcome.
 *
 * This is navigation only: the API refuses every call without a valid token anyway.
 */
export default function AppLayout() {
  const session = useSession();

  // A cold start straight into an (app) route still shows the launch screen first.
  if (session.status === 'loading') return <LaunchScreen />;
  if (session.status === 'error') {
    return (
      <Screen>
        <ErrorState error={session.error} onRetry={session.refetch} />
      </Screen>
    );
  }
  if (session.status !== 'ready') return <Redirect href="/" />;

  return (
    <CurrentUserContext.Provider value={session.me}>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.page } }}
      />
    </CurrentUserContext.Provider>
  );
}
