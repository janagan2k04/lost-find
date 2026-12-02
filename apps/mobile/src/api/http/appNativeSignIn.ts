import type { SignInInput } from '@lostfind/shared';
import { exchangeCodeAsync, type TokenResponse } from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import { ApiError } from '../types';
import { REDIRECT_URI, asgardeoUrls, httpConfig } from './config';

/**
 * Sign-in with Asgardeo's app-native authentication API, so our own Login screen can sign
 * users in without a browser:
 *   1. POST /oauth2/authorize with response_mode=direct → a flowId and the login step.
 *   2. POST the email and password to that step → an authorization code.
 *   3. Exchange the code (with the PKCE verifier) for tokens.
 * The password goes only to Asgardeo, over HTTPS, and is not kept anywhere.
 */

type FlowMessage = {
  messageId: string;
  message: string;
  context?: { key: string; value: string }[];
};

type FlowResponse = {
  flowId?: string;
  flowStatus?: string;
  nextStep?: {
    authenticators?: { authenticatorId: string; requiredParams?: string[] }[];
    messages?: FlowMessage[];
  };
  messages?: FlowMessage[];
  authData?: { code?: string };
  links?: { name: string; href: string }[];
  // Error responses (bad client id, app-native sign-in turned off, …).
  description?: string;
};

export async function signInWithPassword({ email, password }: SignInInput): Promise<TokenResponse> {
  const { discovery } = asgardeoUrls();
  const clientId = httpConfig('asgardeoClientId');
  const { verifier, challenge } = await makePkce();

  const start = await postToAsgardeo(discovery.authorizationEndpoint, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formEncode({
      client_id: clientId,
      response_type: 'code',
      response_mode: 'direct',
      redirect_uri: REDIRECT_URI,
      // internal_user_password_update lets the user change their own password later
      // (Change Password); Asgardeo grants it only to this signed-in user.
      scope: 'openid profile email internal_user_password_update',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      // The app's network layer keeps Asgardeo's session cookie, and without this Asgardeo
      // would sign the last user in again without checking the password typed here.
      prompt: 'login',
    }),
  });

  // The login flow is set up with one username-and-password step. Anything else (social
  // login, a second factor) is a step this app has no screen for. A flow that is already
  // complete is refused too: the password on the form must always be checked.
  const step = start.nextStep?.authenticators?.find((a) => a.requiredParams?.includes('password'));
  const authnUrl = start.links?.find((link) => link.name === 'authentication')?.href;
  if (!start.flowId || !step || !authnUrl) throw unsupportedFlow();

  const result = await postToAsgardeo(authnUrl, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      flowId: start.flowId,
      selectedAuthenticator: {
        authenticatorId: step.authenticatorId,
        params: { username: email, password },
      },
    }),
  });

  if (result.flowStatus === 'FAIL_INCOMPLETE') {
    throw refusalFor((result.nextStep?.messages ?? result.messages)?.[0]);
  }
  const code = result.authData?.code;
  if (result.flowStatus !== 'SUCCESS_COMPLETED' || !code) throw unsupportedFlow();

  return exchangeCodeAsync(
    { clientId, code, redirectUri: REDIRECT_URI, extraParams: { code_verifier: verifier } },
    discovery,
  ).catch(() => {
    throw new ApiError(0, 'NETWORK', 'Could not finish signing in. Check your connection.');
  });
}

/**
 * Turns Asgardeo's refusal message into one of our sign-in codes. Asgardeo identifies the
 * reason by messageId; the text is checked too, in case a new id is used for a lock.
 */
export function refusalFor(message: FlowMessage | undefined): ApiError {
  switch (message?.messageId) {
    // 17001: no such user, 17002: wrong password. Same answer for both, so the form
    // doesn't reveal which emails have accounts.
    case '17001':
    case '17002': {
      const left = message.context?.find((c) => c.key === 'remainingAttempts')?.value;
      const hint = left ? ` ${left} ${left === '1' ? 'attempt' : 'attempts'} left.` : '';
      return new ApiError(0, 'INVALID_CREDENTIALS', `Incorrect email or password.${hint}`);
    }
    case '17012':
      return new ApiError(
        0,
        'EMAIL_NOT_VERIFIED',
        'Verify your email first: open the link we sent to your university email.',
      );
    case '17003':
      return accountLocked();
  }
  if (message && /lock/i.test(message.message)) return accountLocked();
  return new ApiError(0, 'SERVER_ERROR', 'Sign-in failed. Please try again.');
}

function accountLocked() {
  return new ApiError(
    0,
    'ACCOUNT_LOCKED',
    'Your account is locked after too many wrong passwords. Try again later or reset your password.',
  );
}

function unsupportedFlow() {
  return new ApiError(0, 'SERVER_ERROR', "Sign-in can't continue. Please contact an admin.");
}

/** POSTs to Asgardeo and returns the JSON body; any failure becomes an ApiError. */
async function postToAsgardeo(
  url: string,
  { headers, body }: { headers: Record<string, string>; body: string },
): Promise<FlowResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', ...headers },
      body,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'You are offline.');
  }
  const json = (await response.json().catch(() => ({}))) as FlowResponse;
  if (!response.ok) {
    throw new ApiError(0, 'SERVER_ERROR', json.description ?? 'Sign-in failed. Please try again.');
  }
  return json;
}

function formEncode(fields: Record<string, string>): string {
  return Object.entries(fields)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

const toBase64Url = (base64: string) =>
  base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/**
 * PKCE: a random verifier stays on the phone and only its SHA-256 hash goes in the first
 * request, so a stolen authorization code is useless without this app's verifier.
 */
async function makePkce() {
  const bytes = Crypto.getRandomBytes(32);
  const verifier = toBase64Url(btoa(String.fromCharCode(...bytes)));
  const challenge = toBase64Url(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    }),
  );
  return { verifier, challenge };
}
