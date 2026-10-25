import { registerSchema, resendVerificationSchema } from '@lostfind/shared';
import {
  AuthRequest,
  Prompt,
  ResponseType,
  TokenTypeHint,
  exchangeCodeAsync,
  revokeAsync,
} from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { ApiError, type AuthApi } from '../types';
import { REDIRECT_URI, asgardeoUrls, httpConfig } from './config';
import { request } from './request';
import { clearTokens, getAccessToken, saveTokens, storedRefreshToken } from './session';

// Closes the sign-in browser tab when Asgardeo redirects back (needed on web, harmless elsewhere).
WebBrowser.maybeCompleteAuthSession();

/**
 * Sign-in through Asgardeo's hosted login page: authorization code + PKCE in a browser tab.
 * The app never sees the password. Registering goes through our API, which creates the
 * Asgardeo user, so the university email rule can't be skipped.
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

  async signIn() {
    const { discovery } = asgardeoUrls();
    const clientId = httpConfig('asgardeoClientId');
    const authRequest = new AuthRequest({
      clientId,
      redirectUri: REDIRECT_URI,
      responseType: ResponseType.Code,
      scopes: ['openid', 'profile', 'email'],
      usePKCE: true,
      // Always show the login form, so Log Out followed by Sign In can switch accounts.
      prompt: Prompt.Login,
    });

    const result = await authRequest.promptAsync(discovery);
    if (result.type === 'error') {
      throw new ApiError(
        0,
        'SERVER_ERROR',
        result.error?.description ?? 'Sign-in failed. Please try again.',
      );
    }
    if (result.type !== 'success') {
      throw new ApiError(0, 'CANCELLED', 'Sign-in was cancelled.');
    }

    const tokens = await exchangeCodeAsync(
      {
        clientId,
        code: result.params.code!,
        redirectUri: REDIRECT_URI,
        extraParams: { code_verifier: authRequest.codeVerifier! },
      },
      discovery,
    ).catch(() => {
      throw new ApiError(0, 'NETWORK', 'Could not finish signing in. Check your connection.');
    });
    await saveTokens(tokens);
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

  async openAccountPage() {
    await WebBrowser.openBrowserAsync(asgardeoUrls().myAccount);
  },
};
