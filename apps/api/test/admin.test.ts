import { adminUserSchema, page, pendingRegistrationPageSchema } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createUser, makeApp, resetDb, signToken, testPrisma } from './helpers';

beforeEach(resetDb);

type App = ReturnType<typeof makeApp>['app'];

/** A request signed in as the given user. */
async function as(app: App, user: { asgardeoUserId: string | null }) {
  const auth = `Bearer ${await signToken(user.asgardeoUserId!)}`;
  return {
    get: (path: string) => request(app).get(`/api/v1${path}`).set('Authorization', auth),
    post: (path: string) => request(app).post(`/api/v1${path}`).set('Authorization', auth),
  };
}

/** A student waiting for an admin, verified on the given day. */
const pending = (facultyName: string, verified = new Date('2026-11-10T08:00:00Z')) =>
  createUser({ facultyName, status: 'PENDING_APPROVAL', emailVerifiedAt: verified });

describe('role checks', () => {
  const routes = [
    ['get', '/admin/registrations'],
    ['post', '/admin/registrations/00000000-0000-0000-0000-000000000000/approve'],
    ['post', '/admin/registrations/00000000-0000-0000-0000-000000000000/reject'],
  ] as const;
  const superRoutes = [
    ['get', '/admin/users?role=STUDENT'],
    ['post', '/admin/users/00000000-0000-0000-0000-000000000000/promote'],
    ['post', '/admin/users/00000000-0000-0000-0000-000000000000/revoke'],
  ] as const;

  it('students get 403 on every admin route', async () => {
    const { app } = makeApp();
    const client = await as(app, await createUser());
    for (const [method, path] of [...routes, ...superRoutes]) {
      const res = await client[method](path);
      expect(res.status, path).toBe(403);
      expect(res.body.code, path).toBe('FORBIDDEN');
    }
  });

  it('faculty admins get 403 on the super admin routes', async () => {
    const { app } = makeApp();
    const client = await as(app, await createUser({ role: 'FACULTY_ADMIN' }));
    for (const [method, path] of superRoutes) {
      expect((await client[method](path)).status, path).toBe(403);
    }
  });

  it('an admin whose own account is not approved is refused', async () => {
    const { app } = makeApp();
    const client = await as(app, await createUser({ role: 'SUPER_ADMIN', status: 'REJECTED' }));
    expect((await client.get('/admin/registrations')).status).toBe(403);
  });
});

describe('GET /admin/registrations', () => {
  it("gives a faculty admin only their own faculty's pending students, whatever the filter", async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'FACULTY_ADMIN', facultyName: 'UCSC' });
    const mine = await pending('UCSC');
    await pending('Arts');
    await createUser({ facultyName: 'UCSC', status: 'APPROVED' });

    const res = await (await as(app, admin)).get('/admin/registrations?faculty=Arts');
    expect(res.status).toBe(200);
    const body = pendingRegistrationPageSchema.parse(res.body);
    expect(body.items.map((r) => r.id)).toEqual([mine.id]);
    expect(body.total).toBe(1);
  });

  it('gives the super admin everyone, with faculty and date filters', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const ucsc = await pending('UCSC', new Date('2026-11-01T10:00:00Z'));
    const arts = await pending('Arts', new Date('2026-11-05T10:00:00Z'));
    const other = await createUser({
      facultyId: null,
      facultyOther: 'Institute of Indigenous Medicine',
      status: 'PENDING_APPROVAL',
      emailVerifiedAt: new Date('2026-11-09T10:00:00Z'),
    });
    const client = await as(app, admin);

    const all = pendingRegistrationPageSchema.parse(
      (await client.get('/admin/registrations')).body,
    );
    // Newest first.
    expect(all.items.map((r) => r.id)).toEqual([other.id, arts.id, ucsc.id]);
    expect(all.items[0]).toMatchObject({
      faculty: 'Other',
      facultyOther: 'Institute of Indigenous Medicine',
      requestedAt: '2026-11-09T10:00:00.000Z',
    });

    const byFaculty = pendingRegistrationPageSchema.parse(
      (await client.get('/admin/registrations?faculty=UCSC&faculty=Other')).body,
    );
    expect(byFaculty.items.map((r) => r.id)).toEqual([other.id, ucsc.id]);

    const byDate = pendingRegistrationPageSchema.parse(
      (await client.get('/admin/registrations?from=2026-11-05&to=2026-11-05')).body,
    );
    expect(byDate.items.map((r) => r.id)).toEqual([arts.id]);
    expect(byDate.total).toBe(1);
  });

  it('pages the list but counts every match', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    for (let i = 0; i < 12; i++) await pending('UCSC', new Date(2026, 10, i + 1));
    const client = await as(app, admin);

    const first = pendingRegistrationPageSchema.parse(
      (await client.get('/admin/registrations')).body,
    );
    expect(first.items).toHaveLength(10);
    expect(first.total).toBe(12);
    const second = pendingRegistrationPageSchema.parse(
      (await client.get(`/admin/registrations?cursor=${first.nextCursor}`)).body,
    );
    expect(second.items).toHaveLength(2);
    expect(second.nextCursor).toBeNull();
  });

  it('picks up students who verified their email since the last check', async () => {
    const { app, scim } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const remote = scim.add('2024cs200@stu.ucsc.cmb.ac.lk', false);
    const student = await createUser({ status: 'PENDING_EMAIL', asgardeoUserId: remote.id });
    const client = await as(app, admin);

    expect(
      pendingRegistrationPageSchema.parse((await client.get('/admin/registrations')).body).total,
    ).toBe(0);
    scim.verify(remote.id);
    const res = pendingRegistrationPageSchema.parse(
      (await client.get('/admin/registrations')).body,
    );
    expect(res.items.map((r) => r.id)).toEqual([student.id]);
  });
});

describe('approve', () => {
  it('approves, notifies in the app and emails the student', async () => {
    const { app, mailer } = makeApp();
    const admin = await createUser({ role: 'FACULTY_ADMIN', facultyName: 'UCSC' });
    const student = await pending('UCSC');

    const res = await (await as(app, admin)).post(`/admin/registrations/${student.id}/approve`);
    expect(res.status).toBe(204);

    const row = await testPrisma.user.findUniqueOrThrow({ where: { id: student.id } });
    expect(row).toMatchObject({ status: 'APPROVED', approvedById: admin.id });
    expect(row.approvedAt).toBeInstanceOf(Date);
    const notes = await testPrisma.notification.findMany({ where: { userId: student.id } });
    expect(notes.map((n) => n.type)).toEqual(['ACCOUNT_APPROVED']);
    expect(mailer.sent.map((m) => m.to.email)).toEqual([student.email]);
    expect(mailer.sent[0]!.subject).toMatch(/approved/i);
  });

  it("refuses a faculty admin acting on another faculty's student", async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'FACULTY_ADMIN', facultyName: 'UCSC' });
    const student = await pending('Arts');
    const res = await (await as(app, admin)).post(`/admin/registrations/${student.id}/approve`);
    expect(res.status).toBe(403);
    expect((await testPrisma.user.findUniqueOrThrow({ where: { id: student.id } })).status).toBe(
      'PENDING_APPROVAL',
    );
  });

  it('409 when the registration is not pending (e.g. approved twice)', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const student = await pending('UCSC');
    const client = await as(app, admin);
    expect((await client.post(`/admin/registrations/${student.id}/approve`)).status).toBe(204);
    expect((await client.post(`/admin/registrations/${student.id}/approve`)).status).toBe(409);
    expect(await testPrisma.notification.count()).toBe(1);
  });

  it('404 for an unknown or malformed id', async () => {
    const { app } = makeApp();
    const client = await as(app, await createUser({ role: 'SUPER_ADMIN' }));
    expect((await client.post('/admin/registrations/nope/approve')).status).toBe(404);
    expect(
      (await client.post('/admin/registrations/00000000-0000-0000-0000-000000000000/approve'))
        .status,
    ).toBe(404);
  });

  it('still approves when the email cannot be sent', async () => {
    const { app, mailer } = makeApp();
    mailer.fail = true;
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const student = await pending('UCSC');
    const res = await (await as(app, admin)).post(`/admin/registrations/${student.id}/approve`);
    expect(res.status).toBe(204);
    expect((await testPrisma.user.findUniqueOrThrow({ where: { id: student.id } })).status).toBe(
      'APPROVED',
    );
  });
});

describe('reject', () => {
  it('rejects, deletes the Asgardeo user and emails the student', async () => {
    const { app, scim, mailer } = makeApp();
    const admin = await createUser({ role: 'FACULTY_ADMIN', facultyName: 'UCSC' });
    const remote = scim.add('2024cs300@stu.ucsc.cmb.ac.lk');
    const student = await createUser({
      email: remote.email,
      asgardeoUserId: remote.id,
      status: 'PENDING_APPROVAL',
      emailVerifiedAt: new Date(),
    });

    const res = await (await as(app, admin)).post(`/admin/registrations/${student.id}/reject`);
    expect(res.status).toBe(204);
    expect(scim.users.has(remote.id)).toBe(false);
    const row = await testPrisma.user.findUniqueOrThrow({ where: { id: student.id } });
    expect(row).toMatchObject({ status: 'REJECTED', asgardeoUserId: null });
    expect(mailer.sent.map((m) => m.to.email)).toEqual([remote.email]);
  });

  it("refuses a faculty admin acting on another faculty's student", async () => {
    const { app, scim } = makeApp();
    const admin = await createUser({ role: 'FACULTY_ADMIN', facultyName: 'UCSC' });
    const remote = scim.add('2024ar001@arts.cmb.ac.lk');
    const student = await createUser({
      facultyName: 'Arts',
      asgardeoUserId: remote.id,
      status: 'PENDING_APPROVAL',
    });
    const res = await (await as(app, admin)).post(`/admin/registrations/${student.id}/reject`);
    expect(res.status).toBe(403);
    expect(scim.users.has(remote.id)).toBe(true);
  });

  it('409 for an approved account', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const student = await createUser();
    expect(
      (await (await as(app, admin)).post(`/admin/registrations/${student.id}/reject`)).status,
    ).toBe(409);
  });
});

describe('GET /admin/users', () => {
  const userPage = page(adminUserSchema);

  it('lists approved students, searchable and filterable, by name', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN', fullName: 'Rajkumar Janagan' });
    const amaya = await createUser({ fullName: 'Amaya Perera', registrationNo: '2024/CS/555' });
    const nimal = await createUser({ fullName: 'Nimal Fernando', facultyName: 'Arts' });
    await createUser({ fullName: 'Waiting Student', status: 'PENDING_APPROVAL' });
    await createUser({ fullName: 'Faculty Admin', role: 'FACULTY_ADMIN' });
    const client = await as(app, admin);

    const all = userPage.parse((await client.get('/admin/users?role=STUDENT')).body);
    expect(all.items.map((u) => u.id)).toEqual([amaya.id, nimal.id]);

    const search = userPage.parse((await client.get('/admin/users?role=STUDENT&q=cs/555')).body);
    expect(search.items.map((u) => u.id)).toEqual([amaya.id]);

    const arts = userPage.parse((await client.get('/admin/users?role=STUDENT&faculty=Arts')).body);
    expect(arts.items.map((u) => u.id)).toEqual([nimal.id]);
  });

  it('lists the super admin on the Faculty Admins tab', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN', fullName: 'Rajkumar Janagan' });
    const fa = await createUser({ role: 'FACULTY_ADMIN', fullName: 'Kasun Silva' });
    const res = userPage.parse(
      (await (await as(app, admin)).get('/admin/users?role=FACULTY_ADMIN')).body,
    );
    expect(res.items.map((u) => [u.id, u.role])).toEqual([
      [fa.id, 'FACULTY_ADMIN'],
      [admin.id, 'SUPER_ADMIN'],
    ]);
  });

  it('400 for a missing role', async () => {
    const { app } = makeApp();
    const res = await (
      await as(app, await createUser({ role: 'SUPER_ADMIN' }))
    ).get('/admin/users');
    expect(res.status).toBe(400);
  });
});

describe('promote and revoke', () => {
  it('promotes an approved student and notifies them', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const student = await createUser({ facultyName: 'Arts' });
    const res = await (await as(app, admin)).post(`/admin/users/${student.id}/promote`);
    expect(res.status).toBe(204);
    expect((await testPrisma.user.findUniqueOrThrow({ where: { id: student.id } })).role).toBe(
      'FACULTY_ADMIN',
    );
    const note = await testPrisma.notification.findFirstOrThrow({ where: { userId: student.id } });
    expect(note).toMatchObject({ type: 'ROLE_PROMOTED' });
    expect(note.body).toContain('Arts');
  });

  it('refuses to promote a pending student, an admin or an "Other"-faculty student', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const client = await as(app, admin);
    const waiting = await createUser({ status: 'PENDING_APPROVAL' });
    const fa = await createUser({ role: 'FACULTY_ADMIN' });
    const other = await createUser({ facultyId: null, facultyOther: 'Somewhere' });
    for (const u of [waiting, fa, other, admin]) {
      expect((await client.post(`/admin/users/${u.id}/promote`)).status).toBe(409);
    }
  });

  it('revokes a faculty admin and notifies them', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const fa = await createUser({ role: 'FACULTY_ADMIN' });
    expect((await (await as(app, admin)).post(`/admin/users/${fa.id}/revoke`)).status).toBe(204);
    expect((await testPrisma.user.findUniqueOrThrow({ where: { id: fa.id } })).role).toBe(
      'STUDENT',
    );
    expect(
      (await testPrisma.notification.findFirstOrThrow({ where: { userId: fa.id } })).type,
    ).toBe('ROLE_REVOKED');
  });

  it('refuses to revoke the super admin or a student', async () => {
    const { app } = makeApp();
    const admin = await createUser({ role: 'SUPER_ADMIN' });
    const client = await as(app, admin);
    expect((await client.post(`/admin/users/${admin.id}/revoke`)).status).toBe(409);
    expect((await client.post(`/admin/users/${(await createUser()).id}/revoke`)).status).toBe(409);
  });
});
