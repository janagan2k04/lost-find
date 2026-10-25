/**
 * Public settings for the real API and Asgardeo, from apps/mobile/.env. They are baked into
 * the app bundle, so only public values belong here (no secrets).
 * Each variable is written out in full: Expo only inlines EXPO_PUBLIC_* names it can see literally.
 */
const values = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  asgardeoOrg: process.env.EXPO_PUBLIC_ASGARDEO_ORG,
  asgardeoClientId: process.env.EXPO_PUBLIC_ASGARDEO_CLIENT_ID,
};

const names: Record<keyof typeof values, string> = {
  apiUrl: 'EXPO_PUBLIC_API_URL',
  asgardeoOrg: 'EXPO_PUBLIC_ASGARDEO_ORG',
  asgardeoClientId: 'EXPO_PUBLIC_ASGARDEO_CLIENT_ID',
};

/** Reads one setting, failing with the variable's name so a missing .env entry is obvious. */
export function httpConfig(key: keyof typeof values): string {
  const value = values[key];
  if (!value)
    throw new Error(`${names[key]} is not set in apps/mobile/.env (needed in http mode).`);
  return value.replace(/\/+$/, '');
}

/** Asgardeo endpoints for our organisation. */
export function asgardeoUrls() {
  const base = `https://api.asgardeo.io/t/${httpConfig('asgardeoOrg')}`;
  return {
    discovery: {
      authorizationEndpoint: `${base}/oauth2/authorize`,
      tokenEndpoint: `${base}/oauth2/token`,
      revocationEndpoint: `${base}/oauth2/revoke`,
    },
    /** Asgardeo My Account, where students change their password. */
    myAccount: `https://myaccount.asgardeo.io/t/${httpConfig('asgardeoOrg')}`,
  };
}

/** Where Asgardeo sends the browser back after sign-in; registered on the Mobile app in Asgardeo. */
export const REDIRECT_URI = 'lostfind://oauth/callback';
