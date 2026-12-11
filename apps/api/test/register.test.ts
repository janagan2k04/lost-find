import { apiErrorSchema, type RegisterInput } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import type { PrismaClient } from '../src/db';
import { FakeMailer } from './fakeMailer';
import { FakeScim } from './fakeScim';
import { createUser, makeApp, resetDb, testPrisma, testVerifier } from './helpers';

beforeEach(resetDb);

const valid: RegisterInput = {
  fullName: 'Amaya Perera',
  gender: 'FEMALE',
  faculty: 'UCSC',
  degreeProgramme: 'B.Sc. in Computer Science',
  registrationNo: '2024/CS/123',
  email: '2024cs123@stu.ucsc.cmb.ac.lk',
  password: 'Secret123',
  confirmPassword: 'Secret123',
  termsAccepted: true,
};

const register = (app: ReturnType<typeof makeApp>['app'], body: unknown) =>
  request(app)
    .post('/api/v1/auth/register')
    .send(body as object);

describe('POST /auth/register', () => {
  it('creates the Asgardeo user and a PENDING_EMAIL row', async () => {
    const { app, scim } = makeApp();
    const res = await register(app, { ...valid, email: ' 2024CS123@stu.ucsc.cmb.ac.lk ' });
    expect(res.status).toBe(201);

    // The password goes to Asgardeo only.
    expect(scim.created).toEqual([
      { email: valid.email, password: valid.password, fullName: valid.fullName },
    ]);
    const remote = await scim.findUserByEmail(valid.email);
    expect(remote?.emailVerified).toBe(false);

    const row = await testPrisma.user.findUniqueOrThrow({
      where: { email: valid.email },
      include: { faculty: true },
    });
    expect(row).toMatchObject({
      fullName: 'Amaya Perera',
      gender: 'FEMALE',
      registrationNo: '2024/CS/123',
      asgardeoUserId: remote!.id,
      role: 'STUDENT',
      status: 'PENDING_EMAIL',
      facultyOther: null,
    });
    expect(row.faculty?.name).toBe('UCSC');
  });

  it('keeps the typed faculty when "Other" is picked', async () => {
    const { app } = makeApp();
    const res = await register(app, {
      ...valid,
      faculty: 'Other',
      facultyOther: 'Institute of Indigenous Medicine',
      email: '2024iim001@iim.cmb.ac.lk',
    });
    expect(res.status).toBe(201);
    const row = await testPrisma.user.findUniqueOrThrow({
      where: { email: '2024iim001@iim.cmb.ac.lk' },
    });
    expect(row).toMatchObject({
      facultyId: null,
      facultyOther: 'Institute of Indigenous Medicine',
    });
  });

  it('400 VALIDATION with field messages for a bad form, and calls nothing', async () => {
    const { app, scim } = makeApp();
    const res = await register(app, { ...valid, email: 'amaya@gmail.com', termsAccepted: false });
    expect(res.status).toBe(400);
    const body = apiErrorSchema.parse(res.body);
    expect(body.code).toBe('VALIDATION');
    expect(Object.keys(body.fieldErrors ?? {})).toEqual(
      expect.arrayContaining(['email', 'termsAccepted']),
    );
    expect(scim.created).toHaveLength(0);
  });

  it('400 when the passwords do not match', async () => {
    const { app, scim } = makeApp();
    const res = await register(app, { ...valid, confirmPassword: 'Different1' });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors).toEqual({ confirmPassword: 'Passwords do not match' });
    expect(scim.created).toHaveLength(0);
  });

  it("refuses an address outside the chosen faculty's domain", async () => {
    const { app, scim } = makeApp();
    await testPrisma.faculty.update({
      where: { name: 'UCSC' },
      data: { emailDomain: 'ucsc.cmb.ac.lk' },
    });
    const res = await register(app, { ...valid, email: '2024sc001@sci.cmb.ac.lk' });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors.email).toMatch(/ucsc\.cmb\.ac\.lk/);
    expect(scim.created).toHaveLength(0);
  });

  it('409 CONFLICT when the email already has an account', async () => {
    const { app, scim } = makeApp();
    await createUser({ email: valid.email, status: 'PENDING_APPROVAL' });
    const res = await register(app, valid);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({
      code: 'CONFLICT',
      fieldErrors: { email: 'This email is already registered.' },
    });
    expect(scim.created).toHaveLength(0);
  });

  it('409 CONFLICT when Asgardeo already has the address', async () => {
    const { app, scim } = makeApp();
    scim.add(valid.email);
    const res = await register(app, valid);
    expect(res.status).toBe(409);
    expect(await testPrisma.user.count()).toBe(0);
  });

  it('lets a rejected student register again, reusing and resetting their row', async () => {
    const { app, scim } = makeApp();
    const approver = await createUser({ role: 'SUPER_ADMIN' });
    const old = await createUser({
      email: valid.email,
      status: 'REJECTED',
      asgardeoUserId: null,
      emailVerifiedAt: new Date(),
      approvedById: approver.id,
      approvedAt: new Date(),
      degreeProgramme: 'Old programme',
    });

    const res = await register(app, valid);
    expect(res.status).toBe(201);

    const row = await testPrisma.user.findUniqueOrThrow({ where: { id: old.id } });
    expect(row).toMatchObject({
      status: 'PENDING_EMAIL',
      asgardeoUserId: (await scim.findUserByEmail(valid.email))!.id,
      degreeProgramme: valid.degreeProgramme,
      emailVerifiedAt: null,
      approvedById: null,
      approvedAt: null,
    });
  });

  it('deletes the Asgardeo user again when the row cannot be saved', async () => {
    const scim = new FakeScim();
    // The real test database, except that inserting a user fails.
    const failingPrisma = new Proxy(testPrisma, {
      get(target, prop, receiver) {
        if (prop !== 'user') return Reflect.get(target, prop, receiver);
        return new Proxy(target.user, {
          get(users, key, r) {
            if (key === 'create') return () => Promise.reject(new Error('database down'));
            return Reflect.get(users, key, r);
          },
        });
      },
    }) as PrismaClient;
    const app = createApp({
      prisma: failingPrisma,
      verifyToken: testVerifier,
      scim,
      mailer: new FakeMailer(),
    });

    const res = await register(app, valid);
    expect(res.status).toBe(500);
    expect(scim.created).toHaveLength(1);
    expect(scim.users.size).toBe(0);
  });
});

describe('POST /auth/resend-verification', () => {
  const resend = (app: ReturnType<typeof makeApp>['app'], email: string) =>
    request(app).post('/api/v1/auth/resend-verification').send({ email });

  it('asks Asgardeo to resend for an address still waiting for verification', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add(valid.email, false);
    await createUser({ email: valid.email, status: 'PENDING_EMAIL', asgardeoUserId: remote.id });

    const res = await resend(app, ` ${valid.email.toUpperCase()} `);
    expect(res.status).toBe(202);
    expect(scim.resent).toEqual([valid.email]);
  });

  it('gives the same answer, and sends nothing, for unknown and finished accounts', async () => {
    const { app, scim } = makeApp();
    await createUser({ email: '2024cs401@stu.ucsc.cmb.ac.lk', status: 'APPROVED' });
    await createUser({ email: '2024cs402@stu.ucsc.cmb.ac.lk', status: 'PENDING_APPROVAL' });

    for (const email of [
      '2024cs400@stu.ucsc.cmb.ac.lk',
      '2024cs401@stu.ucsc.cmb.ac.lk',
      '2024cs402@stu.ucsc.cmb.ac.lk',
    ]) {
      const res = await resend(app, email);
      expect(res.status).toBe(202);
      expect(res.text).toBe('');
    }
    expect(scim.resent).toEqual([]);
  });

  it('moves a student who has verified meanwhile on, instead of emailing again', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add(valid.email, true);
    const user = await createUser({
      email: valid.email,
      status: 'PENDING_EMAIL',
      asgardeoUserId: remote.id,
    });

    expect((await resend(app, valid.email)).status).toBe(202);
    expect(scim.resent).toEqual([]);
    expect((await testPrisma.user.findUniqueOrThrow({ where: { id: user.id } })).status).toBe(
      'PENDING_APPROVAL',
    );
  });

  it('sends at most once a minute per address', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add(valid.email, false);
    await createUser({ email: valid.email, status: 'PENDING_EMAIL', asgardeoUserId: remote.id });

    await resend(app, valid.email);
    expect((await resend(app, valid.email)).status).toBe(202);
    expect(scim.resent).toHaveLength(1);
  });

  it('still answers 202 when Asgardeo fails', async () => {
    const { app, scim } = makeApp();
    const remote = scim.add(valid.email, false);
    await createUser({ email: valid.email, status: 'PENDING_EMAIL', asgardeoUserId: remote.id });
    scim.resendVerification = () => Promise.reject(new Error('Asgardeo down'));
    expect((await resend(app, valid.email)).status).toBe(202);
  });

  it('400 for an address that is not a university email', async () => {
    const { app } = makeApp();
    expect((await resend(app, 'someone@gmail.com')).status).toBe(400);
  });
});
