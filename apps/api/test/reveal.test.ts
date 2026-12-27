import { LIMITS } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createUser, makeApp, resetDb, signToken, testPrisma } from './helpers';

const { app } = makeApp();
const NUMBER = '071 234 5678';

let owner: Awaited<ReturnType<typeof createUser>>;
let viewer: Awaited<ReturnType<typeof createUser>>;
let postId: string;

beforeEach(async () => {
  await resetDb();
  owner = await createUser();
  viewer = await createUser();
  const post = await testPrisma.post.create({
    data: {
      type: 'LOST',
      userId: owner.id,
      title: 'Umbrella',
      category: 'Bag',
      locationText: 'Library',
      itemDate: new Date('2026-09-15'),
      description: 'Blue',
      contactNumber: NUMBER,
    },
  });
  postId = post.id;
});

async function call(user: typeof viewer, method: 'get' | 'post', path: string) {
  const token = await signToken(user.asgardeoUserId!);
  return request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
}

const reveal = (user = viewer, id = postId) => call(user, 'post', `/posts/${id}/reveal-contact`);

/** Fills the viewer's log with reveals made some minutes ago. */
const addReveals = (count: number, minutesAgo: number) =>
  testPrisma.contactReveal.createMany({
    data: Array.from({ length: count }, () => ({
      postId,
      viewerId: viewer.id,
      createdAt: new Date(Date.now() - minutesAgo * 60_000),
    })),
  });

describe('POST /posts/:id/reveal-contact', () => {
  it('returns the number and logs who saw it', async () => {
    const res = await reveal();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ contactNumber: NUMBER });
    const log = await testPrisma.contactReveal.findMany();
    expect(log).toEqual([expect.objectContaining({ postId, viewerId: viewer.id })]);
  });

  it('is the only response that contains the number', async () => {
    await reveal();
    for (const path of ['/posts?type=LOST', `/posts/${postId}`]) {
      const res = await call(viewer, 'get', path);
      expect(res.status).toBe(200);
      expect(res.text).not.toContain(NUMBER);
      expect(res.text).not.toContain('contactNumber');
    }
  });

  it('answers 404 for an unknown or malformed id, and logs nothing', async () => {
    expect((await reveal(viewer, '00000000-0000-7000-8000-000000000000')).status).toBe(404);
    expect((await reveal(viewer, 'not-an-id')).status).toBe(404);
    expect(await testPrisma.contactReveal.count()).toBe(0);
  });

  it('refuses once the hourly limit is reached, for that user only', async () => {
    await addReveals(LIMITS.revealsPerHour, 30);
    const res = await reveal();
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('RATE_LIMITED');
    expect(res.text).not.toContain(NUMBER);
    expect((await reveal(await createUser())).status).toBe(200);
  });

  it('forgets reveals older than an hour', async () => {
    await addReveals(LIMITS.revealsPerHour, 61);
    expect((await reveal()).status).toBe(200);
  });

  it('holds the limit when many requests arrive at once', async () => {
    await addReveals(LIMITS.revealsPerHour - 2, 5);
    const results = await Promise.all(Array.from({ length: 6 }, () => reveal()));
    expect(results.filter((r) => r.status === 200)).toHaveLength(2);
    expect(results.filter((r) => r.status === 429)).toHaveLength(4);
  });

  it('gives owners their own number without logging or limiting it', async () => {
    for (let i = 0; i < LIMITS.revealsPerHour + 1; i++) {
      expect((await reveal(owner)).status).toBe(200);
    }
    expect(await testPrisma.contactReveal.count()).toBe(0);
  });
});
