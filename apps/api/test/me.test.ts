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

  it('403 NOT_REGISTERED for a valid Asgardeo user with no Lost Find account', async () => {
    const res = await getMe(app, await signToken('someone-else'));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('NOT_REGISTERED');
  });
});

describe('GET /me — account states', () => {
  it('returns the profile of an approved user, matching the shared schema', async () => {
    const { app } = makeApp();
    const user = await createUser({ role: 'SUPER_ADMIN', facultyName: 'UCSC' });
    const res = await getMe(app, await signToken(user.asgardeoUserId!));
    expect(res.status).toBe(200);
    const me = meSchema.parse(res.body);
    expect(me).toMatchObject({
      id: user.id,
      role: 'SUPER_ADMIN',
      status: 'APPROVED',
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

  it('403 PENDING_APPROVAL while waiting for an admin', async () => {
    const { app } = makeApp();
    const user = await createUser({ status: 'PENDING_APPROVAL' });
    const res = await getMe(app, await signToken(user.asgardeoUserId!));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('PENDING_APPROVAL');
  });

  it('403 REJECTED after a rejection', async () => {
    const { app } = makeApp();
    const user = await createUser({ status: 'REJECTED' });
    const res = await getMe(app, await signToken(user.asgardeoUserId!));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('REJECTED');
  });

  it('moves a PENDING_EMAIL user to PENDING_APPROVAL once Asgardeo says the email is verified', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add('2024cs099@stu.ucsc.cmb.ac.lk', false);
    const user = await createUser({ status: 'PENDING_EMAIL', asgardeoUserId: remote.id });
    const token = await signToken(remote.id);

    // Not verified yet: nothing changes.
    expect((await getMe(app, token)).body.code).toBe('PENDING_APPROVAL');
    expect((await testPrisma.user.findUniqueOrThrow({ where: { id: user.id } })).status).toBe(
      'PENDING_EMAIL',
    );

    scim.verify(remote.id);
    const res = await getMe(app, token);
    expect(res.body.code).toBe('PENDING_APPROVAL');
    const row = await testPrisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row.status).toBe('PENDING_APPROVAL');
    expect(row.emailVerifiedAt).toBeInstanceOf(Date);
  });
});
