import { Router } from 'express';
import type { ScimClient } from '../asgardeo/scim';
import type { PrismaClient } from '../db';
import { accountBlock, currentUser } from '../middleware/auth';
import { toMe, type UserWithFaculty } from '../users';

/**
 * Asgardeo doesn't tell us when a student clicks the verification link, so a PENDING_EMAIL
 * user is checked against Asgardeo here and moved on to PENDING_APPROVAL once verified.
 */
async function syncEmailVerified(
  prisma: PrismaClient,
  scim: ScimClient,
  user: UserWithFaculty,
): Promise<UserWithFaculty> {
  if (user.status !== 'PENDING_EMAIL' || !user.asgardeoUserId) return user;
  const remote = await scim.getUser(user.asgardeoUserId);
  if (!remote?.emailVerified) return user;
  return prisma.user.update({
    where: { id: user.id },
    data: { status: 'PENDING_APPROVAL', emailVerifiedAt: new Date() },
    include: { faculty: true },
  });
}

/**
 * `GET /me` — the signed-in user's profile. Allowed before approval so the app can tell
 * "waiting for approval" and "rejected" apart: those come back as 403 with that code.
 * Mounted behind authenticate + loadUser, but not requireApproved.
 */
export function meRouter(prisma: PrismaClient, scim: ScimClient): Router {
  const router = Router();
  router.get('/me', async (_req, res) => {
    const user = await syncEmailVerified(prisma, scim, currentUser(res));
    const block = accountBlock(user);
    if (block) throw block;
    res.json(toMe(user));
  });
  return router;
}
