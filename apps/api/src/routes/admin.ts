import { userListQuerySchema, type FacultyOption, type UserListQuery } from '@lostfind/shared';
import { Router } from 'express';
import type { PrismaClient } from '../db';
import type { Prisma } from '../generated/prisma/client';
import { requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { pageArgs, toPage } from '../pagination';
import { toAdminUser } from '../users';

/** Faculty names from a filter → a `where` on the user's faculty ("Other" = a typed name). */
function facultyWhere(names: FacultyOption[] | undefined): Prisma.UserWhereInput {
  if (!names?.length) return {};
  const named = names.filter((n) => n !== 'Other');
  const or: Prisma.UserWhereInput[] = [{ faculty: { name: { in: named } } }];
  if (named.length < names.length) or.push({ facultyId: null, facultyOther: { not: null } });
  return { OR: or };
}

/** Admin screens. Every route checks the caller's role here on the server. */
export function adminRouter(prisma: PrismaClient): Router {
  const router = Router();

  router.get(
    '/admin/users',
    requireAdmin,
    validate(userListQuerySchema, 'query', ['faculty']),
    async (req, res) => {
      const q = req.query as unknown as UserListQuery;
      const where: Prisma.UserWhereInput = {
        AND: [
          facultyWhere(q.faculty),
          q.q
            ? {
                OR: [
                  { fullName: { contains: q.q, mode: 'insensitive' } },
                  { email: { contains: q.q, mode: 'insensitive' } },
                  { registrationNo: { contains: q.q, mode: 'insensitive' } },
                ],
              }
            : {},
        ],
      };
      const { skip, take } = pageArgs(q.cursor);
      const rows = await prisma.user.findMany({
        where,
        include: { faculty: true },
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        skip,
        take,
      });
      res.json(toPage(rows.map(toAdminUser), skip));
    },
  );

  return router;
}
