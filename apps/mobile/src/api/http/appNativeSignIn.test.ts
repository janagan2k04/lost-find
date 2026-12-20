import { TokenResponse, exchangeCodeAsync } from 'expo-auth-session';
import { ApiError } from '../types';
import { requestCode, submitCode } from './appNativeSignIn';

jest.mock('./config', () => ({
  httpConfig: (key: string) => ({ asgardeoOrg: 'lostfind', asgardeoClientId: 'cid' })[key],
  asgardeoUrls: () => ({
    discovery: {
      authorizationEndpoint: 'https://asgardeo.test/oauth2/authorize',
      tokenEndpoint: 'https://asgardeo.test/oauth2/token',
    },
  }),
  REDIRECT_URI: 'lostfind://oauth/callback',
}));

jest.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => new Uint8Array(n).fill(7),
  digestStringAsync: async () => 'hash+with/padding==',
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { BASE64: 'base64' },
}));

jest.mock('expo-auth-session', () => ({
  ...jest.requireActual('expo-auth-session'),
  exchangeCodeAsync: jest.fn(),
}));

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();
globalThis.fetch = fetchMock as unknown as typeof fetch;

/** Asgardeo's answer while the Email OTP step waits for one input. */
const asking = (param: 'username' | 'OTPCode', messages?: object[]) => ({
  flowId: 'flow-1',
  flowStatus: messages ? 'FAIL_INCOMPLETE' : 'INCOMPLETE',
  nextStep: {
    stepType: 'AUTHENTICATOR_PROMPT',
    authenticators: [{ authenticatorId: 'email-otp-id', requiredParams: [param] }],
    messages,
  },
  links: [{ name: 'authentication', href: 'https://asgardeo.test/oauth2/authn', method: 'POST' }],
});

const EMAIL = '2024cs086@stu.ucsc.cmb.ac.lk';
const challenge = {
  email: EMAIL,
  flowId: 'flow-1',
  authenticatorId: 'email-otp-id',
  authnUrl: 'https://asgardeo.test/oauth2/authn',
  codeVerifier: 'verifier-1',
};

beforeEach(() => {
  fetchMock.mockReset();
  jest.mocked(exchangeCodeAsync).mockReset();
});

describe('requestCode', () => {
  it('starts a direct flow with PKCE and asks for a code for the address', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, asking('username')))
      .mockResolvedValueOnce(json(200, asking('OTPCode')));

    const result = await requestCode(EMAIL);
    expect(result).toMatchObject({ email: EMAIL, flowId: 'flow-1' });
    expect(result.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const [authorizeUrl, authorize] = fetchMock.mock.calls[0]!;
    expect(authorizeUrl).toBe('https://asgardeo.test/oauth2/authorize');
    const params = new URLSearchParams(String(authorize.body));
    expect(params.get('response_mode')).toBe('direct');
    expect(params.get('client_id')).toBe('cid');
    expect(params.get('code_challenge_method')).toBe('S256');
    // The hash is sent URL-safe and without padding.
    expect(params.get('code_challenge')).toBe('hash-with_padding');
    // Always ask for a code, even if Asgardeo still has a session for this phone.
    expect(params.get('prompt')).toBe('login');

    const [authnUrl, authn] = fetchMock.mock.calls[1]!;
    expect(authnUrl).toBe('https://asgardeo.test/oauth2/authn');
    expect(JSON.parse(String(authn.body))).toEqual({
      flowId: 'flow-1',
      selectedAuthenticator: { authenticatorId: 'email-otp-id', params: { username: EMAIL } },
    });
  });

  it('refuses a login flow with a step the app has no screen for', async () => {
    fetchMock.mockResolvedValueOnce(
      json(200, {
        ...asking('username'),
        nextStep: { authenticators: [{ authenticatorId: 'x' }] },
      }),
    );
    await expect(requestCode(EMAIL)).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('never accepts a flow that finished without asking for a code', async () => {
    fetchMock.mockResolvedValueOnce(
      json(200, { flowStatus: 'SUCCESS_COMPLETED', authData: { code: 'from-old-session' } }),
    );
    await expect(requestCode(EMAIL)).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(exchangeCodeAsync).not.toHaveBeenCalled();
  });

  it('reports NETWORK when Asgardeo cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(requestCode(EMAIL)).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it("shows Asgardeo's description when it rejects the request", async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, { code: 'ABA-60001', description: 'App-native authentication is disabled.' }),
    );
    await expect(requestCode(EMAIL)).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      message: 'App-native authentication is disabled.',
    });
  });
});

describe('submitCode', () => {
  it('sends the code, then exchanges the authorization code with the PKCE verifier', async () => {
    fetchMock.mockResolvedValueOnce(
      json(200, { flowStatus: 'SUCCESS_COMPLETED', authData: { code: 'auth-code-1' } }),
    );
    const tokens = new TokenResponse({ accessToken: 'access-1' });
    jest.mocked(exchangeCodeAsync).mockResolvedValue(tokens);

    await expect(submitCode(challenge, '123456')).resolves.toBe(tokens);

    expect(JSON.parse(String(fetchMock.mock.calls[0]![1].body))).toEqual({
      flowId: 'flow-1',
      selectedAuthenticator: { authenticatorId: 'email-otp-id', params: { OTPCode: '123456' } },
    });
    const [exchange] = jest.mocked(exchangeCodeAsync).mock.calls[0]!;
    expect(exchange.code).toBe('auth-code-1');
    expect(exchange.extraParams?.code_verifier).toBe('verifier-1');
  });

  it.each([
    ['the step is simply asked again', asking('OTPCode')],
    ['an error message comes with it', asking('OTPCode', [{ messageId: '17002' }])],
  ])('turns a wrong code into INVALID_CODE when %s', async (_name, answer) => {
    fetchMock.mockResolvedValueOnce(json(200, answer));
    const error = await submitCode(challenge, '000000').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'INVALID_CODE' });
    expect(exchangeCodeAsync).not.toHaveBeenCalled();
  });

  it.each([{ messageId: '17003' }, { messageId: '99999', message: 'user.account.locked' }])(
    'reports a locked account (%j)',
    async (message) => {
      fetchMock.mockResolvedValueOnce(json(200, asking('OTPCode', [message])));
      await expect(submitCode(challenge, '000000')).rejects.toMatchObject({
        code: 'ACCOUNT_LOCKED',
      });
    },
  );
});
