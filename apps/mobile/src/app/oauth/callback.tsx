import { router } from 'expo-router';
import { useEffect } from 'react';
import { LaunchScreen } from '@/components';

/**
 * `/oauth/callback` — where Asgardeo redirects after sign-in (lostfind://oauth/callback).
 * The sign-in code already receives that redirect itself; the router sees it as a deep link
 * too, so this route just steps back to where sign-in started (or to `/` on a cold start).
 */
export default function OAuthCallback() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return <LaunchScreen />;
}
