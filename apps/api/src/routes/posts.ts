import {
  CLOSED_STATUS,
  STATUSES_BY_TYPE,
  createPostSchema,
  postListQuerySchema,
  setPostStatusSchema,
  updatePostSchema,
  type CreatePostInput,
  type SetPostStatusInput,
  type UpdatePostInput,
} from '@lostfind/shared';
import { Router } from 'express';
import { z } from 'zod';
import type { PrismaClient } from '../db';
import { HttpError, forbidden, invalidField, notFound } from '../errors';
import { isUuid } from '../ids';
import { currentUser } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { listPosts } from '../postList';
import { photoRows, postColumns, postQuery, toPostDetail, toPostSummary } from '../posts';
import { revealContact } from '../reveals';

/** Query strings are text, so `mine=true` is turned into a boolean here. */
const listQuerySchema = postListQuerySchema.extend({ mine: z.stringbool().optional() });

/**
 * Found and lost posts. Any signed-in user can read them; only the owner can change one, and
 * that is checked here whatever buttons the app shows.
 */
export function postsRouter(prisma: PrismaClient): Router {
  const router = Router();

  async function findPost(id: string) {
    const post = isUuid(id) ? await prisma.post.findUnique({ where: { id }, ...postQuery }) : null;
    if (!post) throw notFound('Post');
    return post;
  }

  async function findOwnPost(id: string, userId: string) {
    const post = await findPost(id);
    if (post.userId !== userId) throw forbidden('You can only change your own posts.');
    return post;
  }

  router.get(
    '/posts',
    validate(listQuerySchema, 'query', ['status', 'category', 'faculty']),
    async (req, res) => {
      const query = req.query as unknown as z.infer<typeof listQuerySchema>;
      const viewerId = currentUser(res).id;
      const { items, nextCursor } = await listPosts(prisma, query, viewerId);
      res.json({ items: items.map((post) => toPostSummary(post, viewerId)), nextCursor });
    },
  );

  router.get('/posts/:id', async (req, res) => {
    res.json(toPostDetail(await findPost(req.params.id), currentUser(res).id));
  });

  router.post('/posts', validate(createPostSchema), async (req, res) => {
    const input = req.body as CreatePostInput;
    const userId = currentUser(res).id;
    const post = await prisma.post.create({
      data: {
        ...(await postColumns(prisma, input)),
        type: input.type,
        userId,
        photos: { create: photoRows(input.photoUrls) },
      },
      ...postQuery,
    });
    res.status(201).json(toPostDetail(post, userId));
  });

  // The edit form sends the whole post, so every field and photo is replaced.
  router.patch('/posts/:id', validate(updatePostSchema), async (req, res) => {
    const input = req.body as UpdatePostInput;
    const userId = currentUser(res).id;
    const { id, type } = await findOwnPost(req.params.id as string, userId);
    if (input.type !== type) throw invalidField('type', 'The post type cannot be changed');
    const data = await postColumns(prisma, input);
    const [, post] = await prisma.$transaction([
      prisma.postPhoto.deleteMany({ where: { postId: id } }),
      prisma.post.update({
        where: { id },
        data: { ...data, photos: { create: photoRows(input.photoUrls) } },
        ...postQuery,
      }),
    ]);
    res.json(toPostDetail(post, userId));
  });

  router.patch('/posts/:id/status', validate(setPostStatusSchema), async (req, res) => {
    const { status } = req.body as SetPostStatusInput;
    const userId = currentUser(res).id;
    const { id, type, status: current } = await findOwnPost(req.params.id as string, userId);
    if (!STATUSES_BY_TYPE[type].includes(status)) {
      throw invalidField('status', 'Invalid status for this post type');
    }
    // A Returned / Found post stays closed.
    if (current === CLOSED_STATUS[type] && status !== current) {
      throw new HttpError(409, 'POST_CLOSED', 'This post is closed and cannot be reopened.');
    }
    const post = await prisma.post.update({ where: { id }, data: { status }, ...postQuery });
    res.json(toPostDetail(post, userId));
  });

  router.delete('/posts/:id', async (req, res) => {
    const { id } = await findOwnPost(req.params.id, currentUser(res).id);
    // Photo and reveal rows go with it (ON DELETE CASCADE).
    await prisma.post.delete({ where: { id } });
    res.status(204).end();
  });

  router.post('/posts/:id/reveal-contact', async (req, res) => {
    res.json(await revealContact(prisma, req.params.id, currentUser(res).id));
  });

  return router;
}
