import { updateMeSchema, type UpdateMeInput } from '@lostfind/shared';
import { Router } from 'express';
import type { ScimClient } from '../asgardeo/scim';
import type { PrismaClient } from '../db';
import { HttpError } from '../errors';
import { accountBlock, currentUser, requireApproved } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { syncEmailVerified, toMe } from '../users';

/**
 * Photos are uploaded straight from the phone to Vercel Blob, so a profile photo must be one
 * of our Blob URLs: anything else could point the app at someone else's server.
 */
const isBlobUrl = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
};

/**
 * `GET /me` — the signed-in user's profile. Allowed before approval so the app can tell
 * "waiting for approval" and "rejected" apart: those come back as 403 with that code.
 * `PATCH /me` — the approved user edits the few fields they own. Faculty, degree programme,
 * registration number and email were checked by an admin, so they can't be changed here.
 * Mounted behind authenticate + loadUser.
 */
export function meRouter(prisma: PrismaClient, scim: ScimClient): Router {
  const router = Router();

  router.get('/me', async (_req, res) => {
    const user = await syncEmailVerified(prisma, scim, currentUser(res));
    const block = accountBlock(user);
    if (block) throw block;
    res.json(toMe(user));
  });

  router.patch('/me', requireApproved, validate(updateMeSchema), async (req, res) => {
    const data = req.body as UpdateMeInput;
    if (data.photoUrl && !isBlobUrl(data.photoUrl)) {
      throw new HttpError(400, 'VALIDATION', 'Please check the highlighted fields.', {
        photoUrl: 'Upload the photo through the app',
      });
    }
    const user = await prisma.user.update({
      where: { id: currentUser(res).id },
      data,
      include: { faculty: true },
    });
    res.json(toMe(user));
  });

  return router;
}
