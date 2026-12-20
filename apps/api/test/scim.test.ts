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
  it('creates a passwordless user with a random password, using an M2M token', async () => {
    const email = '2024cs086@stu.ucsc.cmb.ac.lk';
    const created = {
      status: 201,
      body: { id: 'abc', userName: `DEFAULT/${email}`, emails: [email] },
    };
    const { fn, calls } = fakeFetch([tokenResponse, created, created]);
    const scim = client(fn);
    expect(await scim.createUser(email)).toEqual({ id: 'abc', userName: email, email });
    await scim.createUser(email);

    const [token, first, second] = calls;
    expect(token!.url).toBe(`${BASE}/oauth2/token`);
    expect(String(token!.init.body)).toContain('grant_type=client_credentials');
    expect(first!.url).toBe(`${BASE}/scim2/Users`);
    expect((first!.init.headers as Record<string, string>).Authorization).toBe('Bearer m2m-token');

    const [a, b] = [first, second].map((c) => JSON.parse(String(c!.init.body)));
    expect(a.emails).toEqual([{ value: email, primary: true }]);
    expect(a.name).toEqual({ givenName: '2024cs086', familyName: '2024cs086' });
    // Accepted by the password policy (8 to 30 characters, upper, lower, number), never reused.
    expect(a.password).toMatch(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,30}$/);
    expect(a.password).not.toBe(b.password);
  });

  it('reuses the M2M token until it is close to expiry', async () => {
    const { fn, calls } = fakeFetch([tokenResponse, { status: 404 }, { status: 404 }]);
    const scim = client(fn);
    await scim.getUser('a');
    await scim.getUser('b');
    expect(calls.filter((c) => c.url.endsWith('/oauth2/token'))).toHaveLength(1);
  });

  it('reads the user name and the email separately', async () => {
    const { fn } = fakeFetch([
      tokenResponse,
      {
        status: 200,
        body: {
          id: 'abc',
          userName: 'DEFAULT/x@stu.cmb.ac.lk',
          emails: [{ value: 'y@stu.cmb.ac.lk' }],
        },
      },
    ]);
    expect(await client(fn).getUser('abc')).toEqual({
      id: 'abc',
      userName: 'x@stu.cmb.ac.lk',
      email: 'y@stu.cmb.ac.lk',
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
      .createUser('x@stu.cmb.ac.lk')
      .catch((e) => e);
    expect(err).toBeInstanceOf(ScimError);
    expect(err.status).toBe(409);
  });
});
