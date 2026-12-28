
import { reloadAppAsync } from 'expo';
import { getItem, setItem } from 'expo-secure-store';
import { Appearance, Platform } from 'react-native';

const THEME_KEY = 'lostfind.theme';

function getInitialTheme(): boolean {
  try {
    const savedTheme =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(THEME_KEY)
        : getItem(THEME_KEY);

    if (savedTheme) {
      return savedTheme === 'dark';
    }
  } catch {
    // Use device theme if storage is unavailable.
  }

  return Appearance.getColorScheme() === 'dark';
}

export const dark = getInitialTheme();

export async function toggleMode() {
  const nextTheme = dark ? 'light' : 'dark';

  if (Platform.OS === 'web') {
    localStorage.setItem(THEME_KEY, nextTheme);
    location.reload();
  } else {
    setItem(THEME_KEY, nextTheme);
    await reloadAppAsync();
  }
}