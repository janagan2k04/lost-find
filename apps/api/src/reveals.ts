import { LIMITS, type RevealContactResponse } from '@lostfind/shared';
import type { PrismaClient } from './db';
import { HttpError, notFound } from './errors';
import { isUuid } from './ids';

const HOUR_MS = 60 * 60_000;

/**
 * Gives out a post's contact number. This is the only place the number leaves the database.
 *
 * Each reveal is logged, and one user can only make so many in an hour, so nobody can collect
 * every number in the app. Owners reading their own number (the edit form does) don't count.
 */
export async function revealContact(
  prisma: PrismaClient,
  postId: string,
  viewerId: string,
): Promise<RevealContactResponse> {
  const post = isUuid(postId)
    ? await prisma.post.findUnique({
        where: { id: postId },
        select: { userId: true, contactNumber: true },
      })
    : null;
  if (!post) throw notFound('Post');

  if (post.userId !== viewerId) {
    await prisma.$transaction(async (tx) => {
      // Locking the viewer's row makes their reveals wait for each other. Without it, many
      // requests sent at once would all count the same total and get past the limit.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${viewerId}::uuid FOR UPDATE`;
      const recent = await tx.contactReveal.count({
        where: { viewerId, createdAt: { gt: new Date(Date.now() - HOUR_MS) } },
      });
      if (recent >= LIMITS.revealsPerHour) {
        throw new HttpError(
          429,
          'RATE_LIMITED',
          'You have revealed too many contact numbers. Please try again later.',
        );
      }
      await tx.contactReveal.create({ data: { postId, viewerId } });
    });
  }

  return { contactNumber: post.contactNumber };
}
