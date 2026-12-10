import { meSchema } from '@lostfind/shared';
import { TokenError, TokenResponse, refreshAsync } from 'expo-auth-session';
import { z } from 'zod';
import { ApiError } from '../types';
import { request, toQueryString } from './request';
import { clearTokens, getAccessToken, saveTokens } from './session';

jest.mock('./config', () => ({
  httpConfig: (key: string) =>
    ({ apiUrl: 'https://api.test/api/v1', asgardeoOrg: 'lostfind', asgardeoClientId: 'cid' })[key],
  asgardeoUrls: () => ({ discovery: { tokenEndpoint: 'https://asgardeo.test/token' } }),
  REDIRECT_URI: 'lostfind://oauth/callback',
}));

// Secure storage backed by a plain map.
const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

jest.mock('expo-auth-session', () => ({
  ...jest.requireActual('expo-auth-session'),
  refreshAsync: jest.fn(),
}));

const now = () => Math.floor(Date.now() / 1000);

/** Stores tokens issued `ageSeconds` ago that last an hour. */
const signInWith = (accessToken: string, ageSeconds = 0) =>
  saveTokens(
    new TokenResponse({
      accessToken,
      refreshToken: 'refresh-1',
      issuedAt: now() - ageSeconds,
      expiresIn: 3600,
    }),
  );

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();
globalThis.fetch = fetchMock as unknown as typeof fetch;

beforeEach(async () => {
  fetchMock.mockReset();
  jest.mocked(refreshAsync).mockReset();
  await clearTokens();
});

describe('toQueryString', () => {
  it('repeats array keys and leaves out empty values', () => {
    expect(
      toQueryString({ type: 'FOUND', category: ['Wallet', 'Phone'], mine: true, to: undefined }),
    ).toBe('?type=FOUND&category=Wallet&category=Phone&mine=true');
    expect(toQueryString({})).toBe('');
  });
});

describe('request', () => {
  it('sends the access token and returns the parsed body', async () => {
    await signInWith('access-1');
    fetchMock.mockResolvedValue(json(200, { ok: true }));

    const body = await request('GET', '/me', { schema: z.object({ ok: z.boolean() }) });

    expect(body).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.test/api/v1/me');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer access-1');
  });

  it('turns an API error body into an ApiError with its code and field messages', async () => {
    fetchMock.mockResolvedValue(
      json(400, {
        code: 'VALIDATION',
        message: 'Check the fields.',
        fieldErrors: { email: 'Bad' },
      }),
    );
    const error = await request('POST', '/auth/register', { auth: false, body: {} }).catch(
      (e) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION', fieldErrors: { email: 'Bad' } });
  });

  it('403 account states come through as their codes', async () => {
    await signInWith('access-1');
    fetchMock.mockResolvedValue(json(403, { code: 'PENDING_APPROVAL', message: 'Waiting.' }));
    await expect(request('GET', '/me')).rejects.toMatchObject({
      status: 403,
      code: 'PENDING_APPROVAL',
    });
  });

  it('reports NETWORK when the request cannot be sent', async () => {
    await signInWith('access-1');
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(request('GET', '/me')).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });

  it('fails as UNAUTHENTICATED without calling the API when signed out', async () => {
    await expect(request('GET', '/me')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes the token once and retries when the API answers 401', async () => {
    await signInWith('access-1');
    jest
      .mocked(refreshAsync)
      .mockResolvedValue(new TokenResponse({ accessToken: 'access-2', expiresIn: 3600 }));
    fetchMock
      .mockResolvedValueOnce(json(401, { code: 'UNAUTHENTICATED', message: 'Expired.' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await request('POST', '/notifications/read', { body: { ids: ['n1'] } });

    const retry = fetchMock.mock.calls[1]![1];
    expect((retry.headers as Record<string, string>).Authorization).toBe('Bearer access-2');
  });

  it('rejects a response that does not match the shared schema', async () => {
    await signInWith('access-1');
    fetchMock.mockResolvedValue(json(200, { unexpected: true }));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(request('GET', '/me', { schema: meSchema })).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
    warn.mockRestore();
  });
});

describe('getAccessToken', () => {
  it('returns the stored token while it is fresh', async () => {
    await signInWith('access-1');
    expect(await getAccessToken()).toBe('access-1');
    expect(refreshAsync).not.toHaveBeenCalled();
  });

  it('refreshes an expiring token, keeping the refresh token when none is sent back', async () => {
    await signInWith('access-1', 3590);
    jest
      .mocked(refreshAsync)
      .mockResolvedValue(new TokenResponse({ accessToken: 'access-2', expiresIn: 3600 }));

    expect(await getAccessToken()).toBe('access-2');
    expect(jest.mocked(refreshAsync).mock.calls[0]![0]).toMatchObject({
      refreshToken: 'refresh-1',
    });
    expect(mockStore.get('lostfind.auth.refreshToken')).toBe('refresh-1');
  });

  it('shares one refresh between concurrent callers', async () => {
    await signInWith('access-1', 3590);
    jest
      .mocked(refreshAsync)
      .mockResolvedValue(new TokenResponse({ accessToken: 'access-2', expiresIn: 3600 }));
    const tokens = await Promise.all([getAccessToken(), getAccessToken(), getAccessToken()]);
    expect(tokens).toEqual(['access-2', 'access-2', 'access-2']);
    expect(refreshAsync).toHaveBeenCalledTimes(1);
  });

  it('signs the user out when the refresh token is no longer valid', async () => {
    await signInWith('access-1', 3590);
    jest.mocked(refreshAsync).mockRejectedValue(new TokenError({ error: 'invalid_grant' }));
    expect(await getAccessToken()).toBeNull();
    expect(mockStore.size).toBe(0);
  });

  it('keeps the user signed in when the refresh fails because the phone is offline', async () => {
    await signInWith('access-1', 3590);
    jest.mocked(refreshAsync).mockRejectedValue(new TypeError('Network request failed'));
    await expect(getAccessToken()).rejects.toMatchObject({ code: 'NETWORK' });
    expect(mockStore.get('lostfind.auth.refreshToken')).toBe('refresh-1');
  });
});

describe('admin and notification calls', () => {
  // Imported here so the module mocks above apply to it.
  const { httpClient } = jest.requireActual<typeof import('./index')>('./index');

  it('sends the registration filters as repeated query keys', async () => {
    await signInWith('access-1');
    fetchMock.mockResolvedValue(json(200, { items: [], nextCursor: null, total: 0 }));

    const result = await httpClient.admin.listRegistrations({
      faculty: ['UCSC', 'Other'],
      from: '2026-11-01',
    });

    expect(result.total).toBe(0);
    expect(fetchMock.mock.calls[0]![0]).toBe(
      'https://api.test/api/v1/admin/registrations?faculty=UCSC&faculty=Other&from=2026-11-01',
    );
  });

  it('approves with an empty 204 response', async () => {
    await signInWith('access-1');
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(httpClient.admin.approve('u-1')).resolves.toBeUndefined();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.test/api/v1/admin/registrations/u-1/approve');
    expect(init.method).toBe('POST');
  });

  it('marks notifications read with their ids', async () => {
    await signInWith('access-1');
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await httpClient.notifications.markRead(['n-1', 'n-2']);
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body as string)).toEqual({ ids: ['n-1', 'n-2'] });
  });
});
