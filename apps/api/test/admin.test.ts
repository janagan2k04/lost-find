import { adminUserSchema, page } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createUser, makeApp, resetDb, signToken } from './helpers';

beforeEach(resetDb);

const { app } = makeApp();
const userPage = page(adminUserSchema);

async function listUsers(user: { asgardeoUserId: string | null }, query = '') {
  const token = await signToken(user.asgardeoUserId!);
  return request(app).get(`/api/v1/admin/users${query}`).set('Authorization', `Bearer ${token}`);
}

const createAdmin = () => createUser({ role: 'ADMIN', fullName: 'Rajkumar Janagan' });

describe('GET /admin/users', () => {
  it('is refused for a student', async () => {
    const res = await listUsers(await createUser());
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('is refused without a token', async () => {
    expect((await request(app).get('/api/v1/admin/users')).status).toBe(401);
  });

  it('lists everyone by name, including users with an empty profile', async () => {
    const admin = await createAdmin();
    await createUser({
      fullName: 'Amal',
      facultyId: null,
      gender: null,
      degreeProgramme: null,
      registrationNo: null,
    });
    const { items } = userPage.parse((await listUsers(admin)).body);
    expect(items.map((u) => [u.fullName, u.role, u.faculty])).toEqual([
      ['Amal', 'STUDENT', null],
      ['Rajkumar Janagan', 'ADMIN', 'UCSC'],
    ]);
  });

  it('searches name, email and registration number', async () => {
    const admin = await createAdmin();
    await createUser({ fullName: 'Kavindu Perera', email: 'kp1@stu.cmb.ac.lk' });
    await createUser({ fullName: 'Other Person', registrationNo: '2022/A/0311' });
    const names = async (q: string) =>
      userPage
        .parse((await listUsers(admin, `?q=${encodeURIComponent(q)}`)).body)
        .items.map((u) => u.fullName);
    expect(await names('kavindu')).toEqual(['Kavindu Perera']);
    expect(await names('KP1@')).toEqual(['Kavindu Perera']);
    expect(await names('2022/a')).toEqual(['Other Person']);
  });

  it('filters by faculty; "Other" means a typed name, not an empty one', async () => {
    const admin = await createAdmin();
    await createUser({ fullName: 'Law Student', facultyName: 'Law' });
    await createUser({ fullName: 'Typed', facultyId: null, facultyOther: 'Sports Unit' });
    await createUser({ fullName: 'Empty', facultyId: null });
    const names = async (query: string) =>
      userPage.parse((await listUsers(admin, query)).body).items.map((u) => u.fullName);
    expect(await names('?faculty=Law')).toEqual(['Law Student']);
    expect(await names('?faculty=Law&faculty=Other')).toEqual(['Law Student', 'Typed']);
  });

  it('pages the list', async () => {
    const admin = await createAdmin();
    for (let i = 0; i < 11; i++) await createUser();
    const first = userPage.parse((await listUsers(admin)).body);
    expect(first.items).toHaveLength(10);
    const second = userPage.parse((await listUsers(admin, `?cursor=${first.nextCursor}`)).body);
    expect(second.items).toHaveLength(2);
    expect(second.nextCursor).toBeNull();
  });
});

describe('removed routes', () => {
  it.each([
    ['post', '/auth/register'],
    ['post', '/auth/resend-verification'],
  ] as const)('%s %s is gone', async (method, path) => {
    const token = await signToken((await createAdmin()).asgardeoUserId!);
    const res = await request(app)
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
