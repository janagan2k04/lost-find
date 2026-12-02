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
      // Sign-in starts here with response_mode=direct, so Asgardeo answers with JSON
      // instead of a login page.
      authorizationEndpoint: `${base}/oauth2/authorize`,
      tokenEndpoint: `${base}/oauth2/token`,
      revocationEndpoint: `${base}/oauth2/revoke`,
    },
    /** Asgardeo's Self Password Update API: the signed-in user changes their own password. */
    changePassword: `${base}/api/users/v1/me/change-password`,
    /** Runs the flows built in Asgardeo's Flow Builder, e.g. password recovery. Needs no token. */
    flowExecution: `${base}/api/server/v1/flow/execute`,
  };
}

/**
 * The redirect URI registered on the Mobile app in Asgardeo. Sign-in happens without a
 * browser, so nothing is redirected here, but Asgardeo still checks it on every sign-in
 * and code exchange.
 */
export const REDIRECT_URI = 'lostfind://oauth/callback';
