import { page, postDetailSchema, postSummarySchema, type CreatePostInput } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { blobUrl } from './fakeBlob';
import { createUser, makeApp, resetDb, signToken, testPrisma } from './helpers';

beforeEach(resetDb);

const { app } = makeApp();
const postPage = page(postSummarySchema);

type Method = 'get' | 'post' | 'patch' | 'delete';
type TestUser = { asgardeoUserId: string | null };

async function call(user: TestUser, method: Method, path: string, body?: object) {
  const token = await signToken(user.asgardeoUserId!);
  const req = request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
  return body ? req.send(body) : req;
}

const found = {
  type: 'FOUND',
  title: 'Black Wallet',
  category: 'Wallet',
  faculty: 'UCSC',
  locationText: 'Ground floor canteen',
  itemDate: '2026-09-28',
  description: 'Black leather wallet.',
  photoUrls: [blobUrl('a'), blobUrl('b')],
  contactNumber: '071 234 5678',
} satisfies CreatePostInput;

const lost = {
  type: 'LOST',
  title: 'Blue Umbrella',
  category: 'Other',
  categoryOther: 'Umbrella',
  locationText: 'Main library',
  itemDate: '2026-09-20',
  description: 'Wooden handle.',
  photoUrls: [],
  contactNumber: '0777654321',
} satisfies CreatePostInput;

async function createPost(user: TestUser, body: object = found) {
  const res = await call(user, 'post', '/posts', body);
  expect(res.status).toBe(201);
  return postDetailSchema.parse(res.body);
}

describe('every posts route', () => {
  it.each([
    ['get', '/posts?type=FOUND'],
    ['post', '/posts'],
    ['get', '/posts/x'],
    ['patch', '/posts/x'],
    ['patch', '/posts/x/status'],
    ['delete', '/posts/x'],
    ['post', '/posts/x/reveal-contact'],
    ['post', '/uploads/token'],
  ] as const)('%s %s needs a signed-in user', async (method, path) => {
    expect((await request(app)[method](`/api/v1${path}`)).status).toBe(401);
  });
});

describe('POST /posts', () => {
  it('creates a found post, Active and owned by the caller', async () => {
    const user = await createUser({ fullName: 'Nimal Fernando' });
    const post = await createPost(user);
    expect(post).toMatchObject({
      type: 'FOUND',
      status: 'ACTIVE',
      faculty: 'UCSC',
      itemDate: '2026-09-28',
      isOwner: true,
      thumbnailUrl: blobUrl('a'),
      photoUrls: [blobUrl('a'), blobUrl('b')],
      postedBy: { fullName: 'Nimal Fernando', faculty: 'UCSC' },
    });
  });

  it('creates a lost post without a faculty or photos', async () => {
    const post = await createPost(await createUser(), lost);
    expect(post).toMatchObject({ faculty: null, categoryOther: 'Umbrella', thumbnailUrl: null });
  });

  it('keeps a typed faculty for "Other", and drops typed names that do not apply', async () => {
    const user = await createUser();
    const typed = await createPost(user, {
      ...found,
      faculty: 'Other',
      facultyOther: 'Sports Unit',
    });
    expect(typed).toMatchObject({ faculty: 'Other', facultyOther: 'Sports Unit' });
    const named = await createPost(user, { ...found, facultyOther: 'x', categoryOther: 'y' });
    expect(named).toMatchObject({ faculty: 'UCSC', facultyOther: null, categoryOther: null });
  });

  it('ignores an owner or status sent by the caller', async () => {
    const [user, other] = [await createUser(), await createUser()];
    const post = await createPost(user, { ...found, userId: other.id, status: 'RETURNED' });
    expect(post).toMatchObject({ isOwner: true, status: 'ACTIVE' });
  });

  it.each([
    ['photoUrls', { ...found, photoUrls: [] }],
    ['photoUrls', { ...found, photoUrls: ['https://evil.test/a.jpg'] }],
    ['photoUrls', { ...found, photoUrls: Array(6).fill(blobUrl('a')) }],
    ['contactNumber', { ...found, contactNumber: '123' }],
    ['categoryOther', { ...lost, categoryOther: '' }],
    ['faculty', { ...found, faculty: undefined }],
  ])('refuses a bad %s', async (field, body) => {
    const res = await call(await createUser(), 'post', '/posts', body);
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors).toHaveProperty(field);
    expect(await testPrisma.post.count()).toBe(0);
  });
});

describe('GET /posts', () => {
  it('lists one type, newest item date first, without contact numbers', async () => {
    const user = await createUser();
    await createPost(user, { ...found, title: 'Older', itemDate: '2026-09-01' });
    await createPost(user, { ...found, title: 'Newer', itemDate: '2026-09-30' });
    await createPost(user, lost);
    const res = await call(user, 'get', '/posts?type=FOUND');
    expect(postPage.parse(res.body).items.map((p) => p.title)).toEqual(['Newer', 'Older']);
    expect(res.text).not.toContain('contactNumber');
    expect(res.text).not.toContain(found.contactNumber);
  });

  it('mine=true lists only the caller’s posts; mine=false lists everyone’s', async () => {
    const [me, other] = [await createUser(), await createUser()];
    await createPost(me, { ...found, title: 'Mine' });
    await createPost(other, { ...found, title: 'Theirs' });
    const mine = postPage.parse((await call(me, 'get', '/posts?type=FOUND&mine=true')).body);
    expect(mine.items.map((p) => [p.title, p.isOwner])).toEqual([['Mine', true]]);
    const all = postPage.parse((await call(me, 'get', '/posts?type=FOUND&mine=false')).body);
    expect(all.items).toHaveLength(2);
  });

  it('pages the list without repeating a post', async () => {
    const user = await createUser();
    for (let i = 0; i < 12; i++) await createPost(user);
    const first = postPage.parse((await call(user, 'get', '/posts?type=FOUND')).body);
    expect(first.items).toHaveLength(10);
    const cursor = encodeURIComponent(first.nextCursor!);
    const second = postPage.parse(
      (await call(user, 'get', `/posts?type=FOUND&cursor=${cursor}`)).body,
    );
    expect(second.items).toHaveLength(2);
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.items, ...second.items].map((p) => p.id)).size).toBe(12);
  });

  it('refuses a missing type or a bad cursor', async () => {
    const user = await createUser();
    expect((await call(user, 'get', '/posts')).status).toBe(400);
    expect((await call(user, 'get', '/posts?type=FOUND&cursor=abc')).status).toBe(400);
  });
});

describe('GET /posts/:id', () => {
  it('shows another user’s post without the contact number', async () => {
    const post = await createPost(await createUser());
    const res = await call(await createUser(), 'get', `/posts/${post.id}`);
    expect(postDetailSchema.parse(res.body)).toMatchObject({ id: post.id, isOwner: false });
    expect(res.text).not.toContain('contactNumber');
    expect(res.text).not.toContain(found.contactNumber);
  });

  it('answers 404 for an unknown or malformed id', async () => {
    const user = await createUser();
    const unknown = '00000000-0000-7000-8000-000000000000';
    expect((await call(user, 'get', `/posts/${unknown}`)).status).toBe(404);
    expect((await call(user, 'get', '/posts/not-an-id')).status).toBe(404);
  });
});

describe('PATCH /posts/:id', () => {
  it('replaces the fields and the photos', async () => {
    const user = await createUser();
    const { id } = await createPost(user);
    const res = await call(user, 'patch', `/posts/${id}`, {
      ...found,
      title: 'Brown Wallet',
      faculty: 'Law',
      photoUrls: [blobUrl('b'), blobUrl('c')],
    });
    expect(postDetailSchema.parse(res.body)).toMatchObject({
      title: 'Brown Wallet',
      faculty: 'Law',
      photoUrls: [blobUrl('b'), blobUrl('c')],
    });
    expect(await testPrisma.postPhoto.count()).toBe(2);
  });

  it('cannot change a found post into a lost one', async () => {
    const user = await createUser();
    const { id } = await createPost(user);
    const res = await call(user, 'patch', `/posts/${id}`, lost);
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors).toHaveProperty('type');
  });
});

describe('PATCH /posts/:id/status', () => {
  it.each([
    ['found', found, 'RETURNED'],
    ['lost', lost, 'FOUND'],
  ] as const)('closes a %s post for good', async (_name, body, closed) => {
    const user = await createUser();
    const { id } = await createPost(user, body);
    const res = await call(user, 'patch', `/posts/${id}/status`, { status: closed });
    expect(res.body.status).toBe(closed);
    const reopen = await call(user, 'patch', `/posts/${id}/status`, { status: 'ACTIVE' });
    expect(reopen.status).toBe(409);
    expect(reopen.body.code).toBe('POST_CLOSED');
  });

  it('refuses a status of the other post type', async () => {
    const user = await createUser();
    const { id } = await createPost(user);
    const res = await call(user, 'patch', `/posts/${id}/status`, { status: 'FOUND' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /posts/:id', () => {
  it('removes the post and its photos', async () => {
    const user = await createUser();
    const { id } = await createPost(user);
    expect((await call(user, 'delete', `/posts/${id}`)).status).toBe(204);
    expect((await call(user, 'get', `/posts/${id}`)).status).toBe(404);
    expect(await testPrisma.postPhoto.count()).toBe(0);
  });
});

describe('someone else’s post', () => {
  it.each([
    ['patch', '', { ...found, title: 'Hacked' }],
    ['patch', '/status', { status: 'RETURNED' }],
    ['delete', '', undefined],
  ] as const)('%s %s is refused, even for the admin', async (method, suffix, body) => {
    const { id } = await createPost(await createUser());
    for (const user of [await createUser(), await createUser({ role: 'ADMIN' })]) {
      const res = await call(user, method, `/posts/${id}${suffix}`, body);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
    }
    const row = await testPrisma.post.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ title: found.title, status: 'ACTIVE' });
  });
});

describe('POST /uploads/token', () => {
  it('gives a signed-in user an upload link', async () => {
    const res = await call(await createUser(), 'post', '/uploads/token');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ uploadUrl: 'https://blob.test/upload?signature=test' });
  });
});
