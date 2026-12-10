import { Router } from 'express';
import type { PrismaClient } from '../db';

/** `GET /faculties` — the faculty names for dropdowns and filters, in the seeded order. */
export function facultiesRouter(prisma: PrismaClient): Router {
  const router = Router();
  router.get('/faculties', async (_req, res) => {
    const faculties = await prisma.faculty.findMany({ orderBy: { id: 'asc' } });
    res.json(faculties.map((f) => f.name));
  });
  return router;
}
