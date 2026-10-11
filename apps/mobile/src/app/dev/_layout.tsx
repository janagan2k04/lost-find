import { Redirect, Stack } from 'expo-router';

/** Developer-only routes (the component gallery). Release builds are sent back to the start. */
export default function DevLayout() {
  if (!__DEV__) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
