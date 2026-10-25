import { FACULTIES } from '@lostfind/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { seed } from '../src/seed';
import { FakeScim } from './fakeScim';
import { testPrisma } from './helpers';

const env = {
  SUPER_ADMIN_EMAIL: '2024CS086@stu.ucsc.cmb.ac.lk',
  SUPER_ADMIN_FULL_NAME: 'Rajkumar Janagan',
  SUPER_ADMIN_GENDER: 'MALE',
  SUPER_ADMIN_FACULTY: 'UCSC',
  SUPER_ADMIN_DEGREE_PROGRAMME: 'B.Sc. in Computer Science',
  SUPER_ADMIN_REGISTRATION_NO: '2024/CS/086',
  SUPER_ADMIN_PASSWORD: 'Str0ng-pass',
};
const email = '2024cs086@stu.ucsc.cmb.ac.lk';

// The seed runs on an empty database, so this file empties it without re-adding faculties.
beforeEach(async () => {
  await testPrisma.$executeRawUnsafe(
    'TRUNCATE contact_reveals, notifications, post_photos, posts, users, faculties RESTART IDENTITY CASCADE',
  );
});

describe('seed', () => {
  it('adds every faculty and creates the Super Admin in Asgardeo and Neon', async () => {
    const scim = new FakeScim();
    const result = await seed(testPrisma, scim, env);

    expect(result.superAdmin).toEqual({ email, asgardeo: 'created' });
    expect(await testPrisma.faculty.count()).toBe(FACULTIES.length);

    const remote = await scim.findUserByEmail(email);
    const user = await testPrisma.user.findUniqueOrThrow({
      where: { email },
      include: { faculty: true },
    });
    expect(user).toMatchObject({
      role: 'SUPER_ADMIN',
      status: 'APPROVED',
      asgardeoUserId: remote!.id,
      registrationNo: '2024/CS/086',
    });
    expect(user.faculty?.name).toBe('UCSC');
  });

  it('links an Asgardeo user that already exists, without needing a password', async () => {
    const scim = new FakeScim();
    const existing = scim.add(email);
    const result = await seed(testPrisma, scim, { ...env, SUPER_ADMIN_PASSWORD: undefined });

    expect(result.superAdmin.asgardeo).toBe('linked');
    expect(scim.users.size).toBe(1);
    const user = await testPrisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.asgardeoUserId).toBe(existing.id);
  });

  it('can run again without duplicating anything, and restores the Super Admin role', async () => {
    const scim = new FakeScim();
    await seed(testPrisma, scim, env);
    await testPrisma.user.update({ where: { email }, data: { role: 'STUDENT' } });
    await seed(testPrisma, scim, env);

    expect(await testPrisma.faculty.count()).toBe(FACULTIES.length);
    expect(await testPrisma.user.count()).toBe(1);
    expect(scim.users.size).toBe(1);
    expect((await testPrisma.user.findUniqueOrThrow({ where: { email } })).role).toBe(
      'SUPER_ADMIN',
    );
  });

  it('refuses an address outside the university', async () => {
    await expect(
      seed(testPrisma, new FakeScim(), { ...env, SUPER_ADMIN_EMAIL: 'superadmin@gmail.com' }),
    ).rejects.toThrow(/SUPER_ADMIN_EMAIL/);
  });

  it('asks for a password when the Asgardeo user has to be created', async () => {
    await expect(
      seed(testPrisma, new FakeScim(), { ...env, SUPER_ADMIN_PASSWORD: undefined }),
    ).rejects.toThrow(/SUPER_ADMIN_PASSWORD/);
  });
});
