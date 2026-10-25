import { Router } from 'express';
import type { PrismaClient } from '../db';

/**
 * `GET /health` — public. Also runs a trivial query, so it shows whether Neon is reachable
 * (and wakes a sleeping Neon database before a demo).
 */
export function healthRouter(prisma: PrismaClient): Router {
  const router = Router();
  router.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'ok' });
    } catch (err) {
      console.error('Health check: database unreachable', err);
      res.status(503).json({ status: 'degraded', database: 'unreachable' });
    }
  });
  return router;
}
