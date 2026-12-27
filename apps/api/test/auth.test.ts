import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ScimError } from '../src/asgardeo/scim';
import { makeApp, resetDb, testPrisma } from './helpers';

beforeEach(resetDb);

const EMAIL = '2024cs112@stu.ucsc.cmb.ac.lk';

const start = (app: ReturnType<typeof makeApp>['app'], email: string) =>
  request(app).post('/api/v1/auth/start').send({ email });

describe('POST /auth/start', () => {
  it('creates the Asgardeo user for a new address, and nothing in our database', async () => {
    const { app, scim } = makeApp();
    const res = await start(app, ' 2024CS112@stu.ucsc.cmb.ac.lk ');
    expect(res.status).toBe(204);
    expect([...scim.users.values()].map((u) => u.email)).toEqual([EMAIL]);
    expect(await testPrisma.user.count()).toBe(0);
  });

  it('answers the same for an address that already has a user', async () => {
    const { app, scim } = makeApp();
    scim.add(EMAIL);
    expect((await start(app, EMAIL)).status).toBe(204);
    expect(scim.users.size).toBe(1);
  });

  it.each(['someone@gmail.com', 'someone@evilcmb.ac.lk', 'not-an-email', ''])(
    'refuses %j and creates nobody',
    async (email) => {
      const { app, scim } = makeApp();
      const res = await start(app, email);
      expect(res.status).toBe(400);
      expect(res.body.fieldErrors.email).toBeTruthy();
      expect(scim.users.size).toBe(0);
    },
  );

  it('is fine when another request created the user at the same moment', async () => {
    const { app, scim } = makeApp();
    scim.createUser = async () => {
      throw new ScimError(409, 'User already exists.');
    };
    expect((await start(app, EMAIL)).status).toBe(204);
  });

  it('answers 500 without details when Asgardeo fails', async () => {
    const { app, scim } = makeApp();
    scim.createUser = async () => {
      throw new ScimError(503, 'secret detail');
    };
    const res = await start(app, EMAIL);
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret detail');
  });

  it('limits how many new accounts one address can create, but not existing users', async () => {
    const { app, scim } = makeApp();
    for (let i = 0; i < 50; i++) {
      expect((await start(app, `new${i}@stu.cmb.ac.lk`)).status).toBe(204);
    }
    const res = await start(app, 'one-more@stu.cmb.ac.lk');
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('RATE_LIMITED');
    expect(scim.users.size).toBe(50);
    expect((await start(app, 'new0@stu.cmb.ac.lk')).status).toBe(204);
  });
});
