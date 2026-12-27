import { FACULTIES } from '@lostfind/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { seed } from '../src/seed';
import { testPrisma } from './helpers';

const env = {
  ADMIN_EMAIL: '2024CS086@stu.ucsc.cmb.ac.lk',
  ADMIN_FULL_NAME: 'Rajkumar Janagan',
  ADMIN_GENDER: 'MALE',
  ADMIN_FACULTY: 'UCSC',
  ADMIN_DEGREE_PROGRAMME: 'B.Sc. in Computer Science',
  ADMIN_REGISTRATION_NO: '2024/CS/086',
};
const email = '2024cs086@stu.ucsc.cmb.ac.lk';

// The seed runs on an empty database, so this file empties it without re-adding faculties.
beforeEach(async () => {
  await testPrisma.$executeRawUnsafe(
    'TRUNCATE contact_reveals, notifications, post_photos, posts, users, faculties RESTART IDENTITY CASCADE',
  );
});

describe('seed', () => {
  it('adds every faculty and the admin, to be linked on first sign-in', async () => {
    expect(await seed(testPrisma, env)).toEqual({ faculties: FACULTIES.length, adminEmail: email });
    expect(await testPrisma.faculty.count()).toBe(FACULTIES.length);
    const user = await testPrisma.user.findUniqueOrThrow({
      where: { email },
      include: { faculty: true },
    });
    expect(user).toMatchObject({
      role: 'ADMIN',
      asgardeoUserId: null,
      registrationNo: '2024/CS/086',
    });
    expect(user.faculty?.name).toBe('UCSC');
  });

  it('can run again: no duplicates, the role is restored and the Asgardeo link is kept', async () => {
    await seed(testPrisma, env);
    await testPrisma.user.update({
      where: { email },
      data: { role: 'STUDENT', asgardeoUserId: 'asgardeo-1' },
    });
    await seed(testPrisma, env);

    expect(await testPrisma.faculty.count()).toBe(FACULTIES.length);
    expect(await testPrisma.user.count()).toBe(1);
    expect(await testPrisma.user.findUniqueOrThrow({ where: { email } })).toMatchObject({
      role: 'ADMIN',
      asgardeoUserId: 'asgardeo-1',
    });
  });

  it('refuses an address outside the university', async () => {
    await expect(seed(testPrisma, { ...env, ADMIN_EMAIL: 'superadmin@gmail.com' })).rejects.toThrow(
      /ADMIN_EMAIL/,
    );
  });
});
