import { signInCodeSchema, startSignInSchema } from '@lostfind/shared';
import { TokenTypeHint, revokeAsync } from 'expo-auth-session';
import type { AuthApi } from '../types';
import { requestCode, submitCode } from './appNativeSignIn';
import { asgardeoUrls, httpConfig } from './config';
import { request } from './request';
import { clearTokens, getAccessToken, saveTokens, storedRefreshToken } from './session';

/**
 * Sign-in happens on our own Login screen. Our API first makes sure the address has an Asgardeo
 * user, then the app asks Asgardeo to email a code and checks it (see appNativeSignIn).
 */
export const httpAuth: AuthApi = {
  async startSignIn(input) {
    const { email } = startSignInSchema.parse(input);
    await request('POST', '/auth/start', { body: { email }, auth: false });
    return requestCode(email);
  },

  async confirmSignIn(challenge, input) {
    await saveTokens(await submitCode(challenge, signInCodeSchema.parse(input).code));
  },

  async signOut() {
    // Revoke the refresh token so it can't be used again. Even if that fails (offline),
    // the tokens are still removed from the phone.
    const refreshToken = await storedRefreshToken();
    if (refreshToken) {
      await revokeAsync(
        {
          clientId: httpConfig('asgardeoClientId'),
          token: refreshToken,
          tokenTypeHint: TokenTypeHint.RefreshToken,
        },
        asgardeoUrls().discovery,
      ).catch(() => undefined);
    }
    await clearTokens();
  },

  getAccessToken: () => getAccessToken(),
};
