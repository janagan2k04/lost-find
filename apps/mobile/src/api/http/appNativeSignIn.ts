import { exchangeCodeAsync, type TokenResponse } from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import { ApiError, type SignInChallenge } from '../types';
import { REDIRECT_URI, asgardeoUrls, httpConfig } from './config';

/**
 * Sign-in with Asgardeo's app-native authentication API, so our own Login screen can sign
 * users in without a browser or a password:
 *   1. POST /oauth2/authorize with response_mode=direct → a flowId and the Email OTP step.
 *   2. POST the email address to that step → Asgardeo emails a code.
 *   3. POST the code → an authorization code.
 *   4. Exchange the authorization code (with the PKCE verifier) for tokens.
 * Steps 1–2 are requestCode, steps 3–4 are submitCode.
 */

type FlowMessage = { messageId?: string; message?: string };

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

/** The names Asgardeo's Email OTP step uses for its two inputs. */
const EMAIL_PARAM = 'username';
const CODE_PARAM = 'OTPCode';

export async function requestCode(email: string): Promise<SignInChallenge> {
  const { discovery } = asgardeoUrls();
  const { verifier, challenge } = await makePkce();

  const start = await postToAsgardeo(discovery.authorizationEndpoint, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formEncode({
      client_id: httpConfig('asgardeoClientId'),
      response_type: 'code',
      response_mode: 'direct',
      redirect_uri: REDIRECT_URI,
      scope: 'openid profile email',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      // The app's network layer keeps Asgardeo's session cookie, and without this Asgardeo
      // would sign the last user in again without checking the address typed here.
      prompt: 'login',
    }),
  });

  // The login flow has a single Email OTP step. Anything else is a step this app has no screen
  // for. A flow that is already complete is refused too: a code must always be checked.
  const step = stepAsking(start, EMAIL_PARAM);
  const authnUrl = start.links?.find((link) => link.name === 'authentication')?.href;
  if (!start.flowId || !step || !authnUrl) throw unsupportedFlow();

  const flow = { flowId: start.flowId, authenticatorId: step.authenticatorId, authnUrl };
  const sent = await answerStep(flow, { [EMAIL_PARAM]: email });
  if (!stepAsking(sent, CODE_PARAM)) throw isLocked(sent) ? accountLocked() : unsupportedFlow();

  return { email, codeVerifier: verifier, ...flow };
}

export async function submitCode(challenge: SignInChallenge, code: string): Promise<TokenResponse> {
  const result = await answerStep(challenge, { [CODE_PARAM]: code });

  if (result.flowStatus !== 'SUCCESS_COMPLETED') {
    if (isLocked(result)) throw accountLocked();
    // For a wrong or expired code Asgardeo asks for the code again, with or without a message.
    if (stepAsking(result, CODE_PARAM) || result.flowStatus === 'FAIL_INCOMPLETE') {
      throw new ApiError(
        0,
        'INVALID_CODE',
        'The code is incorrect or has expired. Check it or ask for a new one.',
      );
    }
    throw unsupportedFlow();
  }
  const authorizationCode = result.authData?.code;
  if (!authorizationCode) throw unsupportedFlow();

  return exchangeCodeAsync(
    {
      clientId: httpConfig('asgardeoClientId'),
      code: authorizationCode,
      redirectUri: REDIRECT_URI,
      extraParams: { code_verifier: challenge.codeVerifier },
    },
    asgardeoUrls().discovery,
  ).catch(() => {
    throw new ApiError(0, 'NETWORK', 'Could not finish signing in. Check your connection.');
  });
}

const stepAsking = (response: FlowResponse, param: string) =>
  response.nextStep?.authenticators?.find((a) => a.requiredParams?.includes(param));

function answerStep(
  flow: Pick<SignInChallenge, 'flowId' | 'authenticatorId' | 'authnUrl'>,
  params: Record<string, string>,
): Promise<FlowResponse> {
  return postToAsgardeo(flow.authnUrl, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      flowId: flow.flowId,
      selectedAuthenticator: { authenticatorId: flow.authenticatorId, params },
    }),
  });
}

/** 17003 is Asgardeo's id for a locked account; the text is checked too, in case that changes. */
function isLocked(response: FlowResponse): boolean {
  const messages = [...(response.nextStep?.messages ?? []), ...(response.messages ?? [])];
  return messages.some((m) => m.messageId === '17003' || /lock/i.test(m.message ?? ''));
}

const accountLocked = () =>
  new ApiError(
    0,
    'ACCOUNT_LOCKED',
    'Your account is locked after too many wrong codes. Please try again later.',
  );

const unsupportedFlow = () =>
  new ApiError(0, 'SERVER_ERROR', "Sign-in can't continue. Please contact an admin.");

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
