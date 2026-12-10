import { FACULTIES, meSchema, notificationSchema, page } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createUser, makeApp, resetDb, signToken, testPrisma } from './helpers';

beforeEach(resetDb);

const { app } = makeApp();

/** A request signed in as the given user. */
async function as(user: { asgardeoUserId: string | null }) {
  const token = await signToken(user.asgardeoUserId!);
  return {
    get: (path: string) =>
      request(app).get(`/api/v1${path}`).set('Authorization', `Bearer ${token}`),
    post: (path: string, body?: object) =>
      request(app).post(`/api/v1${path}`).set('Authorization', `Bearer ${token}`).send(body),
    patch: (path: string, body: object) =>
      request(app).patch(`/api/v1${path}`).set('Authorization', `Bearer ${token}`).send(body),
  };
}

describe('approved-only routes', () => {
  it('refuse an account that is still waiting for approval', async () => {
    const user = await createUser({ status: 'PENDING_APPROVAL' });
    const res = await (await as(user)).get('/faculties');
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('PENDING_APPROVAL');
  });

  it('refuse a request without a token', async () => {
    expect((await request(app).get('/api/v1/faculties')).status).toBe(401);
  });
});

describe('GET /faculties', () => {
  it('lists the faculties in order', async () => {
    const res = await (await as(await createUser())).get('/faculties');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([...FACULTIES]);
  });
});

describe('PATCH /me', () => {
  it('updates the fields the user owns', async () => {
    const user = await createUser();
    const photoUrl = 'https://abc123.public.blob.vercel-storage.com/profile/me.jpg';
    const res = await (
      await as(user)
    ).patch('/me', { fullName: '  New Name ', gender: 'OTHER', photoUrl, pushEnabled: false });
    expect(res.status).toBe(200);
    expect(meSchema.parse(res.body)).toMatchObject({
      fullName: 'New Name',
      gender: 'OTHER',
      photoUrl,
      pushEnabled: false,
    });
  });

  it('ignores locked fields such as email, faculty and role', async () => {
    const user = await createUser();
    const res = await (
      await as(user)
    ).patch('/me', { email: 'x@cmb.ac.lk', role: 'SUPER_ADMIN', registrationNo: 'hacked' });
    expect(res.status).toBe(200);
    const row = await testPrisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row).toMatchObject({
      email: user.email,
      role: 'STUDENT',
      registrationNo: user.registrationNo,
    });
  });

  it('removes the photo with null', async () => {
    const user = await createUser({ photoUrl: 'https://a.public.blob.vercel-storage.com/x.jpg' });
    const res = await (await as(user)).patch('/me', { photoUrl: null });
    expect(res.body.photoUrl).toBeNull();
  });

  it('refuses a photo that is not one of our uploads', async () => {
    const user = await createUser();
    const res = await (await as(user)).patch('/me', { photoUrl: 'https://evil.test/me.jpg' });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors.photoUrl).toBeTruthy();
  });

  it('is refused before approval', async () => {
    const user = await createUser({ status: 'PENDING_APPROVAL' });
    const res = await (await as(user)).patch('/me', { fullName: 'X' });
    expect(res.status).toBe(403);
  });
});

describe('notifications', () => {
  const notificationPage = page(notificationSchema);

  async function notify(userId: string, title: string, createdAt: Date) {
    return testPrisma.notification.create({
      data: { userId, type: 'GENERAL', title, body: 'Body', createdAt },
    });
  }

  it("lists only the caller's notifications, newest first, in pages", async () => {
    const user = await createUser();
    const other = await createUser();
    for (let i = 0; i < 12; i++) await notify(user.id, `N${i}`, new Date(2026, 0, i + 1));
    await notify(other.id, 'Not yours', new Date(2026, 5, 1));

    const client = await as(user);
    const first = notificationPage.parse((await client.get('/notifications')).body);
    expect(first.items).toHaveLength(10);
    expect(first.items[0]!.title).toBe('N11');
    expect(first.items.some((n) => n.title === 'Not yours')).toBe(false);
    expect(first.nextCursor).not.toBeNull();

    const second = notificationPage.parse(
      (await client.get(`/notifications?cursor=${first.nextCursor}`)).body,
    );
    expect(second.items.map((n) => n.title)).toEqual(['N1', 'N0']);
    expect(second.nextCursor).toBeNull();
  });

  it('400 for a bad cursor', async () => {
    const res = await (await as(await createUser())).get('/notifications?cursor=abc');
    expect(res.status).toBe(400);
  });

  it("marks the caller's notifications read, and never anyone else's", async () => {
    const user = await createUser();
    const other = await createUser();
    const mine = await notify(user.id, 'Mine', new Date());
    const theirs = await notify(other.id, 'Theirs', new Date());

    const res = await (
      await as(user)
    ).post('/notifications/read', { ids: [mine.id, theirs.id, 'not-a-uuid'] });
    expect(res.status).toBe(204);

    const rows = await testPrisma.notification.findMany();
    expect(rows.find((n) => n.id === mine.id)!.readAt).toBeInstanceOf(Date);
    expect(rows.find((n) => n.id === theirs.id)!.readAt).toBeNull();
  });
});
