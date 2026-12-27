import { updateMeSchema, type UpdateMeInput } from '@lostfind/shared';
import { Router } from 'express';
import type { PrismaClient } from '../db';
import { HttpError } from '../errors';
import { currentUser } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { toMe } from '../users';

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

const invalid = (field: string, message: string) =>
  new HttpError(400, 'VALIDATION', 'Please check the highlighted fields.', { [field]: message });

/** The columns for a chosen faculty: a faculty row, or the typed name for "Other". */
async function facultyFields(
  prisma: PrismaClient,
  { faculty, facultyOther }: Pick<UpdateMeInput, 'faculty' | 'facultyOther'>,
) {
  if (faculty === undefined) return {}; // not being changed
  if (faculty === null) return { facultyId: null, facultyOther: null };
  if (faculty === 'Other') return { facultyId: null, facultyOther: facultyOther ?? null };
  const row = await prisma.faculty.findUnique({ where: { name: faculty } });
  if (!row) throw invalid('faculty', 'Select your faculty');
  return { facultyId: row.id, facultyOther: null };
}

/**
 * `GET /me` — the signed-in user's profile.
 * `PATCH /me` — the user edits their own details. The email and the role can't be changed here.
 * Mounted behind authenticate + loadUser.
 */
export function meRouter(prisma: PrismaClient): Router {
  const router = Router();

  router.get('/me', (_req, res) => {
    res.json(toMe(currentUser(res)));
  });

  router.patch('/me', validate(updateMeSchema), async (req, res) => {
    const { faculty, facultyOther, ...fields } = req.body as UpdateMeInput;
    if (fields.photoUrl && !isBlobUrl(fields.photoUrl)) {
      throw invalid('photoUrl', 'Upload the photo through the app');
    }
    const user = await prisma.user.update({
      where: { id: currentUser(res).id },
      data: { ...fields, ...(await facultyFields(prisma, { faculty, facultyOther })) },
      include: { faculty: true },
    });
    res.json(toMe(user));
  });

  return router;
}
