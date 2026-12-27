import { page, postSummarySchema } from '@lostfind/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Prisma } from '../src/generated/prisma/client';
import { createUser, makeApp, resetDb, signToken, testPrisma } from './helpers';

const { app } = makeApp();
const postPage = page(postSummarySchema);

let viewer: Awaited<ReturnType<typeof createUser>>;
let poster: Awaited<ReturnType<typeof createUser>>;

beforeEach(async () => {
  await resetDb();
  viewer = await createUser();
  poster = await createUser();
});

/** Inserts a found wallet by `poster`; override what the test is about. */
async function addPost(
  title: string,
  { facultyName, ...fields }: Partial<Prisma.PostUncheckedCreateInput> & { facultyName?: string },
) {
  const faculty = facultyName
    ? await testPrisma.faculty.findUniqueOrThrow({ where: { name: facultyName } })
    : null;
  return testPrisma.post.create({
    data: {
      title,
      type: 'FOUND',
      userId: poster.id,
      category: 'Wallet',
      facultyId: faculty?.id ?? null,
      locationText: 'Canteen',
      itemDate: new Date('2026-09-15'),
      description: 'Test item',
      contactNumber: '071 234 5678',
      ...fields,
    },
  });
}

async function get(query: string) {
  const token = await signToken(viewer.asgardeoUserId!);
  return request(app).get(`/api/v1/posts?${query}`).set('Authorization', `Bearer ${token}`);
}

/** Titles matching a query, sorted so tests don't depend on the list order. */
async function titles(query: string) {
  const res = await get(query);
  expect(res.status).toBe(200);
  return postPage
    .parse(res.body)
    .items.map((p) => p.title)
    .sort();
}

describe('post filters', () => {
  it('category: any of the chosen ones', async () => {
    await addPost('wallet', {});
    await addPost('phone', { category: 'Phone' });
    await addPost('keys', { category: 'Keys' });
    expect(await titles('type=FOUND&category=Phone')).toEqual(['phone']);
    expect(await titles('type=FOUND&category=Phone&category=Keys')).toEqual(['keys', 'phone']);
  });

  it('faculty: any of the chosen ones; "Other" means a typed name', async () => {
    await addPost('ucsc', { facultyName: 'UCSC' });
    await addPost('law', { facultyName: 'Law' });
    await addPost('typed', { facultyOther: 'Sports Unit' });
    expect(await titles('type=FOUND&faculty=UCSC&faculty=Law')).toEqual(['law', 'ucsc']);
    expect(await titles('type=FOUND&faculty=Other')).toEqual(['typed']);
  });

  it('faculty is ignored for lost posts, which have none', async () => {
    await addPost('lost', { type: 'LOST' });
    expect(await titles('type=LOST&faculty=UCSC')).toEqual(['lost']);
  });

  it('status', async () => {
    await addPost('active', {});
    await addPost('returned', { status: 'RETURNED' });
    expect(await titles('type=FOUND')).toEqual(['active', 'returned']);
    expect(await titles('type=FOUND&status=RETURNED')).toEqual(['returned']);
  });

  it('date range: includes both ends, and either end can be left open', async () => {
    for (const day of ['01', '10', '20', '30']) {
      await addPost(day, { itemDate: new Date(`2026-09-${day}`) });
    }
    expect(await titles('type=FOUND&from=2026-09-10&to=2026-09-20')).toEqual(['10', '20']);
    expect(await titles('type=FOUND&from=2026-09-20')).toEqual(['20', '30']);
    expect(await titles('type=FOUND&to=2026-09-01')).toEqual(['01']);
  });

  it('combines every filter', async () => {
    const match = { facultyName: 'Law', itemDate: new Date('2026-09-15'), userId: viewer.id };
    await addPost('match', match);
    await addPost('other category', { ...match, category: 'Bag' });
    await addPost('other faculty', { ...match, facultyName: 'Arts' });
    await addPost('other date', { ...match, itemDate: new Date('2026-08-15') });
    await addPost('other status', { ...match, status: 'RETURNED' });
    await addPost('other owner', { ...match, userId: poster.id });
    await addPost('other type', { ...match, facultyName: undefined, type: 'LOST' });
    expect(
      await titles(
        'type=FOUND&category=Wallet&faculty=Law&faculty=UCSC&status=ACTIVE' +
          '&from=2026-09-01&to=2026-09-30&mine=true',
      ),
    ).toEqual(['match']);
  });

  it.each([
    'category=Spaceship',
    'faculty=Hogwarts',
    'status=LOST',
    'from=yesterday',
    'mine=maybe',
  ])('refuses %s', async (filter) => {
    const res = await get(`type=FOUND&${filter}`);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION');
  });
});

describe('paging', () => {
  it('neither repeats nor skips posts when the list changes between pages', async () => {
    // Same item date and time throughout, so only the id separates them.
    const createdAt = new Date('2026-09-16T08:00:00Z');
    const posts = [];
    for (let i = 0; i < 15; i++) posts.push(await addPost(`p${i}`, { createdAt }));

    const first = postPage.parse((await get('type=FOUND&category=Wallet')).body);
    expect(first.items).toHaveLength(10);

    await addPost('new', { itemDate: new Date('2026-09-30') });
    await testPrisma.post.delete({ where: { id: first.items[0]!.id } });

    const second = postPage.parse(
      (await get(`type=FOUND&category=Wallet&cursor=${first.nextCursor}`)).body,
    );
    expect(second.nextCursor).toBeNull();
    const seen = [...first.items, ...second.items].map((p) => p.id);
    expect(seen.sort()).toEqual(posts.map((p) => p.id).sort());
  });

  it('goes across item dates and posting times in order', async () => {
    for (let i = 0; i < 12; i++) {
      await addPost(`p${i}`, {
        itemDate: new Date(`2026-09-${10 + Math.floor(i / 4)}`),
        createdAt: new Date(Date.UTC(2026, 8, 20, i)),
      });
    }
    const first = postPage.parse((await get('type=FOUND')).body);
    const second = postPage.parse((await get(`type=FOUND&cursor=${first.nextCursor}`)).body);
    expect([...first.items, ...second.items].map((p) => p.title)).toEqual(
      Array.from({ length: 12 }, (_, i) => `p${11 - i}`),
    );
  });

  it.each(['abc', '10', Buffer.from('["2026-09-01","x","y"]').toString('base64url')])(
    'refuses the made-up cursor %s',
    async (cursor) => {
      const res = await get(`type=FOUND&cursor=${cursor}`);
      expect(res.status).toBe(400);
      expect(res.body.fieldErrors).toHaveProperty('cursor');
    },
  );
});
