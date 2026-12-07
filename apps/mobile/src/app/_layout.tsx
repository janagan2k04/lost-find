import { Inter_400Regular, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LaunchScreen } from '@/components';
import { queryClient } from '@/lib/queryClient';
import { colors } from '@/theme';

// Keep the splash screen up until Inter has loaded, so no screen renders in the fallback font.
SplashScreen.preventAutoHideAsync();

/** How long the launch screen stays up on every cold start. */
const LAUNCH_SCREEN_MS = 1500;

/**
 * Development only: when a mock control changes (role, account state, empty / error / offline,
 * signed in), refetch every query so the open screen shows the new state straight away.
 */
function useMockControlsSync() {
  useEffect(() => {
    if (!__DEV__) return;
    // Required lazily so release builds never load the mock.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { mockControls } = require('@/api/mock') as typeof import('@/api/mock');
    return mockControls.subscribe(() => void queryClient.invalidateQueries());
  }, []);
}

/**
 * Route map:
 *   /                      Welcome, and the gate that sends a signed-in user on
 *   /login, /forgot-password, /register, /check-email, /account-status, /about, /terms, /privacy   no approval needed
 *   (app)/...              approved users only: the tabs, posts, profile, settings, admin
 *   /dev/gallery           development builds only
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_700Bold });
  const ready = fontsLoaded || !!fontError;
  const [launchShown, setLaunchShown] = useState(false);
  useMockControlsSync();

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    // Android's own splash can only show a colour and the icon, so the full launch screen
    // follows it for a moment, even when the session is ready straight away.
    const timer = setTimeout(() => setLaunchShown(true), LAUNCH_SCREEN_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg.page },
        }}
      />
      {/* On top of the first screen, which loads the session underneath in the meantime. */}
      {!launchShown && (
        <View style={StyleSheet.absoluteFill}>
          <LaunchScreen />
        </View>
      )}
    </QueryClientProvider>
  );
}
