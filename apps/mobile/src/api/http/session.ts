import { TokenError, TokenResponse, refreshAsync } from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import { ApiError } from '../types';
import { asgardeoUrls, httpConfig } from './config';

/**
 * The Asgardeo tokens of the signed-in user, kept in the device's secure storage so the user
 * stays signed in across launches. Each token is its own entry: Android secure storage
 * handles small values best, and a JWT plus a refresh token can pass 2 KB together.
 */
const KEYS = {
  accessToken: 'lostfind.auth.accessToken',
  refreshToken: 'lostfind.auth.refreshToken',
  // issuedAt and expiresIn, as JSON, to know when the access token needs refreshing.
  timing: 'lostfind.auth.timing',
} as const;

export async function saveTokens(tokens: TokenResponse): Promise<void> {
  await SecureStore.setItemAsync(KEYS.accessToken, tokens.accessToken);
  if (tokens.refreshToken) await SecureStore.setItemAsync(KEYS.refreshToken, tokens.refreshToken);
  await SecureStore.setItemAsync(
    KEYS.timing,
    JSON.stringify({ issuedAt: tokens.issuedAt, expiresIn: tokens.expiresIn }),
  );
}

export async function clearTokens(): Promise<void> {
  await Promise.all(Object.values(KEYS).map((key) => SecureStore.deleteItemAsync(key)));
}

async function loadTokens(): Promise<TokenResponse | null> {
  const accessToken = await SecureStore.getItemAsync(KEYS.accessToken);
  if (!accessToken) return null;
  const refreshToken = (await SecureStore.getItemAsync(KEYS.refreshToken)) ?? undefined;
  const timing = JSON.parse((await SecureStore.getItemAsync(KEYS.timing)) ?? '{}') as {
    issuedAt?: number;
    expiresIn?: number;
  };
  return new TokenResponse({ accessToken, refreshToken, ...timing });
}

export async function storedRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEYS.refreshToken);
}

async function refresh(refreshToken: string): Promise<string | null> {
  try {
    const next = await refreshAsync(
      { clientId: httpConfig('asgardeoClientId'), refreshToken },
      asgardeoUrls().discovery,
    );
    // Asgardeo may rotate the refresh token; keep the old one if it sent none.
    if (!next.refreshToken) next.refreshToken = refreshToken;
    await saveTokens(next);
    return next.accessToken;
  } catch (error) {
    // Only Asgardeo refusing the refresh token (expired, revoked) ends the session.
    // Being offline must not sign the user out.
    if (!(error instanceof TokenError)) throw new ApiError(0, 'NETWORK', 'You are offline.');
    await clearTokens();
    return null;
  }
}

async function resolveToken(force: boolean): Promise<string | null> {
  const tokens = await loadTokens();
  if (!tokens) return null;
  // The margin is added to the expiry time, so -60 means "still valid a minute from now".
  const fresh = TokenResponse.isTokenFresh(tokens, -60);
  if (fresh && !force) return tokens.accessToken;
  if (!tokens.refreshToken) {
    if (fresh) return tokens.accessToken;
    await clearTokens();
    return null;
  }
  return refresh(tokens.refreshToken);
}

// Several requests often need a token at the same moment. They share one lookup, so an
// expired token is refreshed once: Asgardeo may rotate refresh tokens, and a second refresh
// with the old one would fail and sign the user out.
let pending: Promise<string | null> | null = null;

/**
 * A usable access token, refreshed first if it expires within a minute (or `force` is set,
 * after the API rejected it). Null when signed out or the session can't be renewed.
 */
export function getAccessToken({ force = false } = {}): Promise<string | null> {
  pending ??= resolveToken(force).finally(() => {
    pending = null;
  });
  return pending;
}
