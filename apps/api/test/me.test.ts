import { meSchema } from '@lostfind/shared';
import { generateKeyPair } from 'jose';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createUser, makeApp, resetDb, signToken, testPrisma } from './helpers';

beforeEach(resetDb);

const getMe = (app: ReturnType<typeof makeApp>['app'], token?: string) => {
  const req = request(app).get('/api/v1/me');
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

describe('GET /me — tokens', () => {
  const { app } = makeApp();

  it('401 without a token', async () => {
    const res = await getMe(app);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
  });

  it('401 for a malformed Authorization header', async () => {
    const res = await request(app).get('/api/v1/me').set('Authorization', 'Token abc');
    expect(res.status).toBe(401);
  });

  it('401 for an expired token', async () => {
    const user = await createUser();
    const token = await signToken(user.asgardeoUserId!, {
      expiresIn: Math.floor(Date.now() / 1000) - 60,
    });
    expect((await getMe(app, token)).status).toBe(401);
  });

  it('401 for a token meant for another app (wrong audience)', async () => {
    const user = await createUser();
    const token = await signToken(user.asgardeoUserId!, { audience: 'some-other-app' });
    expect((await getMe(app, token)).status).toBe(401);
  });

  it('401 for a token from another issuer', async () => {
    const user = await createUser();
    const token = await signToken(user.asgardeoUserId!, { issuer: 'https://evil.test/token' });
    expect((await getMe(app, token)).status).toBe(401);
  });

  it('401 for a token signed with a different key (tampered or forged)', async () => {
    const user = await createUser();
    const { privateKey } = await generateKeyPair('RS256');
    const token = await signToken(user.asgardeoUserId!, { key: privateKey });
    expect((await getMe(app, token)).status).toBe(401);
  });
});

describe('GET /me — first sign-in', () => {
  const EMAIL = '2024cs112@stu.ucsc.cmb.ac.lk';

  it('creates a student account from the email address alone', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add(EMAIL);
    const res = await getMe(app, await signToken(remote.id));
    expect(res.status).toBe(200);
    expect(meSchema.parse(res.body)).toMatchObject({
      email: EMAIL,
      fullName: '2024cs112',
      role: 'STUDENT',
      faculty: 'UCSC', // known from the address domain
      gender: null,
      degreeProgramme: null,
      registrationNo: null,
    });
  });

  it('leaves the faculty empty when the address does not tell', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add('2022a0311@stu.cmb.ac.lk');
    expect((await getMe(app, await signToken(remote.id))).body.faculty).toBeNull();
  });

  it('creates one account when several first requests arrive together', async () => {
    const { app, scim } = makeApp();
    const token = await signToken(scim.add(EMAIL).id);
    const responses = await Promise.all([1, 2, 3, 4].map(() => getMe(app, token)));
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    expect(await testPrisma.user.count()).toBe(1);
  });

  it('links the seeded admin row, keeping its role', async () => {
    const { app, scim } = makeApp();
    const admin = await createUser({ role: 'ADMIN', asgardeoUserId: null });
    const remote = scim.add(admin.email);
    const res = await getMe(app, await signToken(remote.id));
    expect(res.body).toMatchObject({ id: admin.id, role: 'ADMIN' });
  });

  it.each([
    ['an address outside the university', 'someone@gmail.com'],
    ['a lookalike domain', 'someone@evilcmb.ac.lk'],
  ])('refuses %s', async (_name, email) => {
    const { app, scim } = makeApp();
    const res = await getMe(app, await signToken(scim.add(email).id));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
    expect(await testPrisma.user.count()).toBe(0);
  });

  it("never links someone who changed their Asgardeo email to the admin's", async () => {
    const { app, scim } = makeApp();
    const admin = await createUser({ role: 'ADMIN', asgardeoUserId: null });
    const attacker = scim.add(EMAIL);
    attacker.email = admin.email;
    expect((await getMe(app, await signToken(attacker.id))).status).toBe(403);
    const row = await testPrisma.user.findUniqueOrThrow({ where: { id: admin.id } });
    expect(row.asgardeoUserId).toBeNull();
  });

  it('refuses a token whose Asgardeo user no longer exists', async () => {
    const { app } = makeApp();
    expect((await getMe(app, await signToken('deleted-user'))).status).toBe(403);
  });
});

describe('GET /me — profile', () => {
  it('returns the saved profile, matching the shared schema', async () => {
    const { app } = makeApp();
    const user = await createUser({ role: 'ADMIN' });
    const res = await getMe(app, await signToken(user.asgardeoUserId!));
    expect(res.status).toBe(200);
    expect(meSchema.parse(res.body)).toMatchObject({
      id: user.id,
      role: 'ADMIN',
      faculty: 'UCSC',
    });
  });

  it('shows "Other" for a user who typed their own faculty', async () => {
    const { app } = makeApp();
    const user = await createUser({
      facultyId: null,
      facultyOther: 'Institute of Indigenous Medicine',
    });
    const res = await getMe(app, await signToken(user.asgardeoUserId!));
    expect(res.body).toMatchObject({
      faculty: 'Other',
      facultyOther: 'Institute of Indigenous Medicine',
    });
  });
});
