import { TokenResponse, exchangeCodeAsync } from 'expo-auth-session';
import { ApiError } from '../types';
import { refusalFor, signInWithPassword } from './appNativeSignIn';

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

/** What Asgardeo answers when a flow starts: one username-and-password step. */
const flowStarted = {
  flowId: 'flow-1',
  flowStatus: 'INCOMPLETE',
  nextStep: {
    stepType: 'AUTHENTICATOR_PROMPT',
    authenticators: [{ authenticatorId: 'basic-id', requiredParams: ['username', 'password'] }],
  },
  links: [{ name: 'authentication', href: 'https://asgardeo.test/oauth2/authn', method: 'POST' }],
};

const refused = (messageId: string, context?: { key: string; value: string }[]) => ({
  flowId: 'flow-1',
  flowStatus: 'FAIL_INCOMPLETE',
  nextStep: { messages: [{ type: 'ERROR', messageId, message: 'refused', context }] },
});

const credentials = { email: '2024cs086@stu.ucsc.cmb.ac.lk', password: 'secret123' };

beforeEach(() => {
  fetchMock.mockReset();
  jest.mocked(exchangeCodeAsync).mockReset();
});

describe('signInWithPassword', () => {
  it('starts a direct flow with PKCE, sends the credentials, then exchanges the code', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, flowStarted))
      .mockResolvedValueOnce(
        json(200, { flowStatus: 'SUCCESS_COMPLETED', authData: { code: 'code-1' } }),
      );
    const tokens = new TokenResponse({ accessToken: 'access-1' });
    jest.mocked(exchangeCodeAsync).mockResolvedValue(tokens);

    await expect(signInWithPassword(credentials)).resolves.toBe(tokens);

    const [authorizeUrl, authorize] = fetchMock.mock.calls[0]!;
    expect(authorizeUrl).toBe('https://asgardeo.test/oauth2/authorize');
    const params = new URLSearchParams(String(authorize.body));
    expect(params.get('response_mode')).toBe('direct');
    expect(params.get('client_id')).toBe('cid');
    expect(params.get('code_challenge_method')).toBe('S256');
    // The hash is sent URL-safe and without padding.
    expect(params.get('code_challenge')).toBe('hash-with_padding');
    // Always ask for the password, even if Asgardeo still has a session for this phone.
    expect(params.get('prompt')).toBe('login');

    const [authnUrl, authn] = fetchMock.mock.calls[1]!;
    expect(authnUrl).toBe('https://asgardeo.test/oauth2/authn');
    expect(JSON.parse(String(authn.body))).toEqual({
      flowId: 'flow-1',
      selectedAuthenticator: {
        authenticatorId: 'basic-id',
        params: { username: credentials.email, password: credentials.password },
      },
    });

    const [exchange] = jest.mocked(exchangeCodeAsync).mock.calls[0]!;
    expect(exchange.code).toBe('code-1');
    expect(exchange.extraParams?.code_verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('turns a wrong password into INVALID_CREDENTIALS with the attempts left', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, flowStarted))
      .mockResolvedValueOnce(
        json(200, refused('17002', [{ key: 'remainingAttempts', value: '4' }])),
      );

    const error = await signInWithPassword(credentials).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Incorrect email or password. 4 attempts left.',
    });
    expect(exchangeCodeAsync).not.toHaveBeenCalled();
  });

  it('refuses a login flow with a step the app has no screen for', async () => {
    fetchMock.mockResolvedValueOnce(
      json(200, { ...flowStarted, nextStep: { authenticators: [{ authenticatorId: 'totp' }] } }),
    );
    await expect(signInWithPassword(credentials)).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('never accepts a code that was issued without checking the password', async () => {
    fetchMock.mockResolvedValueOnce(
      json(200, { flowStatus: 'SUCCESS_COMPLETED', authData: { code: 'from-old-session' } }),
    );
    await expect(signInWithPassword(credentials)).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(exchangeCodeAsync).not.toHaveBeenCalled();
  });

  it('reports NETWORK when Asgardeo cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(signInWithPassword(credentials)).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it("shows Asgardeo's description when it rejects the request", async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, { code: 'ABA-60001', description: 'App-native authentication is disabled.' }),
    );
    await expect(signInWithPassword(credentials)).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      message: 'App-native authentication is disabled.',
    });
  });
});

describe('refusalFor', () => {
  const message = (messageId: string, text = 'refused') => ({ messageId, message: text });

  it.each([
    ['17001', 'INVALID_CREDENTIALS'],
    ['17002', 'INVALID_CREDENTIALS'],
    ['17012', 'EMAIL_NOT_VERIFIED'],
    ['17003', 'ACCOUNT_LOCKED'],
  ])('maps messageId %s to %s', (id, code) => {
    expect(refusalFor(message(id)).code).toBe(code);
  });

  it('treats an unknown id that mentions a lock as ACCOUNT_LOCKED', () => {
    expect(refusalFor(message('99999', 'user.account.locked')).code).toBe('ACCOUNT_LOCKED');
  });

  it('falls back to SERVER_ERROR', () => {
    expect(refusalFor(message('99999')).code).toBe('SERVER_ERROR');
    expect(refusalFor(undefined).code).toBe('SERVER_ERROR');
  });
});
