import {
  markNotificationsReadSchema,
  type MarkNotificationsReadInput,
  type Notification,
} from '@lostfind/shared';
import { Router } from 'express';
import { z } from 'zod';
import type { PrismaClient } from '../db';
import type { Notification as NotificationRow } from '../generated/prisma/client';
import { isUuid } from '../ids';
import { currentUser } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { pageArgs, toPage } from '../pagination';

const listQuerySchema = z.object({ cursor: z.string().optional() });

const toNotification = (n: NotificationRow): Notification => ({
  id: n.id,
  type: n.type,
  title: n.title,
  body: n.body,
  readAt: n.readAt?.toISOString() ?? null,
  createdAt: n.createdAt.toISOString(),
});

/** The signed-in user's own notifications, newest first. Nobody can read or mark anyone else's. */
export function notificationsRouter(prisma: PrismaClient): Router {
  const router = Router();

  router.get('/notifications', validate(listQuerySchema, 'query'), async (req, res) => {
    const { cursor } = req.query as z.infer<typeof listQuerySchema>;
    const { skip, take } = pageArgs(cursor);
    const rows = await prisma.notification.findMany({
      where: { userId: currentUser(res).id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
    });
    res.json(toPage(rows.map(toNotification), skip));
  });

  router.post('/notifications/read', validate(markNotificationsReadSchema), async (req, res) => {
    const { ids } = req.body as MarkNotificationsReadInput;
    // Ids that aren't the caller's are simply not matched.
    await prisma.notification.updateMany({
      where: { userId: currentUser(res).id, id: { in: ids.filter(isUuid) }, readAt: null },
      data: { readAt: new Date() },
    });
    res.status(204).end();
  });

  return router;
}
