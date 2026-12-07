import { registerSchema, resendVerificationSchema, signInSchema } from '@lostfind/shared';
import { TokenTypeHint, revokeAsync } from 'expo-auth-session';
import type { AuthApi } from '../types';
import { signInWithPassword } from './appNativeSignIn';
import { changePassword } from './changePassword';
import { continuePasswordRecovery, startPasswordRecovery } from './passwordRecovery';
import { asgardeoUrls, httpConfig } from './config';
import { request } from './request';
import { clearTokens, getAccessToken, saveTokens, storedRefreshToken } from './session';

/**
 * Sign-in goes to Asgardeo from our own Login screen (see appNativeSignIn). Registering goes
 * through our API, which creates the Asgardeo user, so the university email rule can't be
 * skipped. Forgot Password and Change Password are our own screens calling Asgardeo's APIs.
 */
export const httpAuth: AuthApi = {
  async register(input) {
    await request('POST', '/auth/register', { body: registerSchema.parse(input), auth: false });
  },

  async resendVerification(email) {
    await request('POST', '/auth/resend-verification', {
      body: resendVerificationSchema.parse({ email }),
      auth: false,
    });
  },

  async signIn(input) {
    await saveTokens(await signInWithPassword(signInSchema.parse(input)));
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

  changePassword,

  startPasswordRecovery,

  continuePasswordRecovery,
};
