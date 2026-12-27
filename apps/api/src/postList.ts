import { LIMITS, type Page, type PostListQuery } from '@lostfind/shared';
import { z } from 'zod';
import type { PrismaClient } from './db';
import { invalidField } from './errors';
import { facultyWhere } from './faculties';
import type { Prisma } from './generated/prisma/client';
import { isUuid } from './ids';
import { postQuery, type PostRow } from './posts';

/** Newest item date first, then newest post. The id settles ties, so the order is always total. */
const newestFirst = [
  { itemDate: 'desc' },
  { createdAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.PostOrderByWithRelationInput[];

/** The filters of the list query as a `where`. Filters combine: a post must match all of them. */
function filterWhere(query: PostListQuery, viewerId: string): Prisma.PostWhereInput {
  return {
    type: query.type,
    ...(query.mine && { userId: viewerId }),
    ...(query.status?.length && { status: { in: query.status } }),
    ...(query.category?.length && { category: { in: query.category } }),
    // Both ends of the date range are included.
    itemDate: {
      ...(query.from && { gte: new Date(query.from) }),
      ...(query.to && { lte: new Date(query.to) }),
    },
    // Lost posts have no faculty, so the filter doesn't apply to them.
    ...(query.type === 'FOUND' && facultyWhere(query.faculty)),
  };
}

/**
 * The cursor holds the sort values of the last post shown, and the next page starts after it.
 * Unlike an offset, a post added or deleted while someone scrolls can't make the next page
 * repeat or skip one.
 */
const cursorSchema = z.tuple([z.iso.date(), z.iso.datetime(), z.string().refine(isUuid)]);

function encodeCursor(post: PostRow): string {
  const values = [
    post.itemDate.toISOString().slice(0, 10),
    post.createdAt.toISOString(),
    post.id,
  ] satisfies z.infer<typeof cursorSchema>;
  return Buffer.from(JSON.stringify(values)).toString('base64url');
}

function afterCursor(cursor: string): Prisma.PostWhereInput {
  let values: unknown;
  try {
    values = JSON.parse(Buffer.from(cursor, 'base64url').toString());
  } catch {
    // Not one of ours; refused below.
  }
  const parsed = cursorSchema.safeParse(values);
  if (!parsed.success) throw invalidField('cursor', 'Invalid cursor');
  const itemDate = new Date(parsed.data[0]);
  const createdAt = new Date(parsed.data[1]);
  return {
    OR: [
      { itemDate: { lt: itemDate } },
      { itemDate, createdAt: { lt: createdAt } },
      { itemDate, createdAt, id: { lt: parsed.data[2] } },
    ],
  };
}

/** One page of the posts matching the filters. */
export async function listPosts(
  prisma: PrismaClient,
  query: PostListQuery,
  viewerId: string,
): Promise<Page<PostRow>> {
  const rows = await prisma.post.findMany({
    where: {
      AND: [filterWhere(query, viewerId), query.cursor ? afterCursor(query.cursor) : {}],
    },
    ...postQuery,
    orderBy: newestFirst,
    // One extra row tells whether another page exists.
    take: LIMITS.pageSize + 1,
  });
  const items = rows.slice(0, LIMITS.pageSize);
  const last = items.at(-1);
  return { items, nextCursor: last && rows.length > items.length ? encodeCursor(last) : null };
}
