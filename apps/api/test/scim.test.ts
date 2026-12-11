import { describe, expect, it } from 'vitest';
import { ScimError, asgardeoScimClient } from '../src/asgardeo/scim';

const BASE = 'https://api.asgardeo.io/t/lostfind';

/** A fetch that records each call and answers from a list of canned responses. */
function fakeFetch(responses: Array<{ status: number; body?: unknown }>) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fn = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    const next = responses.shift() ?? { status: 500 };
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
      status: next.status,
    });
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const tokenResponse = { status: 200, body: { access_token: 'm2m-token', expires_in: 3600 } };

function client(fetch: typeof globalThis.fetch) {
  return asgardeoScimClient({ baseUrl: BASE, clientId: 'id', clientSecret: 'secret', fetch });
}

describe('Asgardeo SCIM2 client', () => {
  it('asks Asgardeo to resend the verification code for the email-verification scenario', async () => {
    const { fn, calls } = fakeFetch([tokenResponse, { status: 202 }]);
    await client(fn).resendVerification('2024cs086@stu.ucsc.cmb.ac.lk');

    const [token, resend] = calls;
    expect(String(token!.init.body)).toContain('internal_user_code_mgt_create');
    expect(resend!.url).toBe(`${BASE}/api/identity/user/v1.0/resend-code`);
    expect(JSON.parse(String(resend!.init.body))).toEqual({
      user: { username: '2024cs086@stu.ucsc.cmb.ac.lk', realm: 'DEFAULT' },
      properties: [{ key: 'RecoveryScenario', value: 'EMAIL_VERIFICATION' }],
    });
  });

  it('turns a refused resend into a ScimError', async () => {
    const { fn } = fakeFetch([tokenResponse, { status: 403, body: { message: 'Forbidden' } }]);
    await expect(client(fn).resendVerification('a@cmb.ac.lk')).rejects.toBeInstanceOf(ScimError);
  });

  it('creates a user with email verification on, using an M2M token', async () => {
    const { fn, calls } = fakeFetch([
      tokenResponse,
      {
        status: 201,
        body: {
          id: 'abc',
          userName: 'DEFAULT/2024cs086@stu.ucsc.cmb.ac.lk',
          emails: ['2024cs086@stu.ucsc.cmb.ac.lk'],
        },
      },
    ]);
    const user = await client(fn).createUser({
      email: '2024cs086@stu.ucsc.cmb.ac.lk',
      password: 'Str0ng-pass',
      fullName: 'Rajkumar Janagan',
    });

    expect(user).toEqual({
      id: 'abc',
      email: '2024cs086@stu.ucsc.cmb.ac.lk',
      emailVerified: false,
    });

    const [token, create] = calls;
    expect(token!.url).toBe(`${BASE}/oauth2/token`);
    expect(String(token!.init.body)).toContain('grant_type=client_credentials');
    expect(create!.url).toBe(`${BASE}/scim2/Users`);
    expect((create!.init.headers as Record<string, string>).Authorization).toBe('Bearer m2m-token');
    const body = JSON.parse(String(create!.init.body));
    expect(body['urn:scim:wso2:schema']).toEqual({ verifyEmail: true });
    expect(body.name).toEqual({ givenName: 'Rajkumar', familyName: 'Janagan' });
  });

  it('reuses the M2M token until it is close to expiry', async () => {
    const { fn, calls } = fakeFetch([tokenResponse, { status: 404 }, { status: 404 }]);
    const scim = client(fn);
    await scim.getUser('a');
    await scim.getUser('b');
    expect(calls.filter((c) => c.url.endsWith('/oauth2/token'))).toHaveLength(1);
  });

  it('reads emailVerified from the WSO2 schema extension', async () => {
    const { fn } = fakeFetch([
      tokenResponse,
      {
        status: 200,
        body: {
          id: 'abc',
          userName: 'DEFAULT/x@cmb.ac.lk',
          'urn:scim:wso2:schema': { emailVerified: 'true' },
        },
      },
    ]);
    expect(await client(fn).getUser('abc')).toEqual({
      id: 'abc',
      email: 'x@cmb.ac.lk',
      emailVerified: true,
    });
  });

  it('finds a user by email, or returns null', async () => {
    const { fn, calls } = fakeFetch([tokenResponse, { status: 200, body: { totalResults: 0 } }]);
    expect(await client(fn).findUserByEmail('x@cmb.ac.lk')).toBeNull();
    expect(decodeURIComponent(calls[1]!.url)).toContain('filter=userName eq "x@cmb.ac.lk"');
  });

  it('turns an Asgardeo error into a ScimError with its status', async () => {
    const { fn } = fakeFetch([tokenResponse, { status: 409, body: { detail: 'User exists' } }]);
    const err = await client(fn)
      .createUser({ email: 'x@cmb.ac.lk', password: 'Str0ng-pass', fullName: 'X' })
      .catch((e) => e);
    expect(err).toBeInstanceOf(ScimError);
    expect(err.status).toBe(409);
  });

  it('treats deleting a user that is already gone as success', async () => {
    const { fn } = fakeFetch([tokenResponse, { status: 404 }]);
    await expect(client(fn).deleteUser('gone')).resolves.toBeUndefined();
  });
});
