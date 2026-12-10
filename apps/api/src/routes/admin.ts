import {
  registrationListQuerySchema,
  userListQuerySchema,
  type FacultyOption,
  type RegistrationListQuery,
  type UserListQuery,
} from '@lostfind/shared';
import { Router, type Response } from 'express';
import type { ScimClient } from '../asgardeo/scim';
import type { PrismaClient } from '../db';
import { HttpError, forbidden, notFound } from '../errors';
import type { Prisma } from '../generated/prisma/client';
import { isUuid } from '../ids';
import { sendQuietly, type Mailer } from '../mail/mailer';
import { approvedEmail, rejectedEmail } from '../mail/templates';
import { currentUser, requireAdmin, requireSuperAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { pageArgs, toPage } from '../pagination';
import {
  syncEmailVerified,
  toAdminUser,
  toPendingRegistration,
  type UserWithFaculty,
} from '../users';

const notPending = () => new HttpError(409, 'CONFLICT', 'This registration is not pending.');

/** Faculty names from a filter → a `where` on the user's faculty ("Other" = no faculty row). */
function facultyWhere(names: FacultyOption[] | undefined): Prisma.UserWhereInput {
  if (!names?.length) return {};
  const named = names.filter((n) => n !== 'Other');
  const or: Prisma.UserWhereInput[] = [{ faculty: { name: { in: named } } }];
  if (named.length < names.length) or.push({ facultyId: null });
  return { OR: or };
}

/**
 * Which users this admin may act on: a faculty admin only their own faculty, the super admin
 * everyone. Students with "Other" as their faculty are therefore the super admin's to handle.
 */
function scopeWhere(admin: UserWithFaculty): Prisma.UserWhereInput {
  return admin.role === 'SUPER_ADMIN' ? {} : { facultyId: admin.facultyId ?? -1 };
}

/** Loads the user named in the URL, or 404. */
async function findTarget(prisma: PrismaClient, id: string): Promise<UserWithFaculty> {
  const user = isUuid(id)
    ? await prisma.user.findUnique({ where: { id }, include: { faculty: true } })
    : null;
  if (!user) throw notFound('User');
  return user;
}

function assertInScope(admin: UserWithFaculty, target: UserWithFaculty): void {
  if (admin.role !== 'SUPER_ADMIN' && target.facultyId !== admin.facultyId) {
    throw forbidden('You can only manage registrations from your own faculty.');
  }
}

/** The calendar dates of a filter, as a range on emailVerifiedAt (UTC days). */
function dateRange(from?: string, to?: string): Prisma.DateTimeFilter | undefined {
  if (!from && !to) return undefined;
  const range: Prisma.DateTimeFilter = {};
  if (from) range.gte = new Date(`${from}T00:00:00.000Z`);
  if (to) {
    const end = new Date(`${to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    range.lt = end;
  }
  return range;
}

const admin = (res: Response) => currentUser(res);

/**
 * Admin screens. Every route checks the caller's role here on the server; a faculty admin is
 * always limited to their own faculty, whatever the app sends. Mounted behind requireApproved.
 */
export function adminRouter(prisma: PrismaClient, scim: ScimClient, mailer: Mailer): Router {
  const router = Router();

  router.get(
    '/admin/registrations',
    requireAdmin,
    validate(registrationListQuerySchema, 'query', ['faculty']),
    async (req, res) => {
      const me = admin(res);
      const q = req.query as unknown as RegistrationListQuery;

      // Pick up students who verified their email since we last looked.
      const unverified = await prisma.user.findMany({
        where: { status: 'PENDING_EMAIL', ...scopeWhere(me) },
        include: { faculty: true },
      });
      await Promise.all(unverified.map((u) => syncEmailVerified(prisma, scim, u)));

      const where: Prisma.UserWhereInput = {
        AND: [
          { status: 'PENDING_APPROVAL' },
          scopeWhere(me),
          // The filters are for the super admin; a faculty admin's scope already decides.
          me.role === 'SUPER_ADMIN' ? facultyWhere(q.faculty) : {},
          { emailVerifiedAt: dateRange(q.from, q.to) },
        ],
      };
      const { skip, take } = pageArgs(q.cursor);
      const [rows, total] = await Promise.all([
        prisma.user.findMany({
          where,
          include: { faculty: true },
          orderBy: [{ emailVerifiedAt: 'desc' }, { id: 'desc' }],
          skip,
          take,
        }),
        prisma.user.count({ where }),
      ]);
      res.json({ ...toPage(rows.map(toPendingRegistration), skip), total });
    },
  );

  router.post('/admin/registrations/:id/approve', requireAdmin, async (req, res) => {
    const me = admin(res);
    const target = await findTarget(prisma, req.params.id as string);
    assertInScope(me, target);

    // Only a still-pending row changes, so two admins approving at once can't both succeed.
    const approved = await prisma.$transaction(async (tx) => {
      const { count } = await tx.user.updateMany({
        where: { id: target.id, status: 'PENDING_APPROVAL' },
        data: { status: 'APPROVED', approvedById: me.id, approvedAt: new Date() },
      });
      if (count === 0) return false;
      await tx.notification.create({
        data: {
          userId: target.id,
          type: 'ACCOUNT_APPROVED',
          title: 'Account Approved',
          body: 'Your account has been approved by your faculty admin. You can now use the Lost Find system.',
        },
      });
      return true;
    });
    if (!approved) throw notPending();

    await sendQuietly(mailer, approvedEmail(target));
    res.status(204).end();
  });

  router.post('/admin/registrations/:id/reject', requireAdmin, async (req, res) => {
    const me = admin(res);
    const target = await findTarget(prisma, req.params.id as string);
    assertInScope(me, target);
    if (target.status !== 'PENDING_APPROVAL') throw notPending();

    // Deleting the Asgardeo user frees the address, so the student can register again.
    // It goes first: if it fails, nothing has changed and the admin can simply retry.
    if (target.asgardeoUserId) await scim.deleteUser(target.asgardeoUserId);
    const { count } = await prisma.user.updateMany({
      where: { id: target.id, status: 'PENDING_APPROVAL' },
      data: { status: 'REJECTED', asgardeoUserId: null },
    });
    if (count === 0) throw notPending();

    // No in-app notification: without an Asgardeo account the student can't sign in to see it.
    await sendQuietly(mailer, rejectedEmail(target));
    res.status(204).end();
  });

  router.get(
    '/admin/users',
    requireSuperAdmin,
    validate(userListQuerySchema, 'query', ['faculty']),
    async (req, res) => {
      const q = req.query as unknown as UserListQuery;
      const where: Prisma.UserWhereInput = {
        AND: [
          { status: 'APPROVED' },
          // The super admin is also the faculty admin of their own faculty, so they are listed
          // on the Faculty Admins tab too (the app shows a Super Admin badge, never Revoke).
          q.role === 'FACULTY_ADMIN'
            ? { role: { in: ['FACULTY_ADMIN', 'SUPER_ADMIN'] } }
            : { role: 'STUDENT' },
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

  router.post('/admin/users/:id/promote', requireSuperAdmin, async (req, res) => {
    const target = await findTarget(prisma, req.params.id as string);
    if (target.role !== 'STUDENT' || target.status !== 'APPROVED') {
      throw new HttpError(409, 'CONFLICT', 'Only approved students can be promoted.');
    }
    // A faculty admin administers their own faculty, so "Other" students have nothing to run.
    if (!target.faculty) {
      throw new HttpError(409, 'CONFLICT', 'Students from "Other" faculties cannot be promoted.');
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: target.id }, data: { role: 'FACULTY_ADMIN' } }),
      prisma.notification.create({
        data: {
          userId: target.id,
          type: 'ROLE_PROMOTED',
          title: 'You are now a Faculty Admin',
          body: `You can approve student registrations for ${target.faculty.name}.`,
        },
      }),
    ]);
    res.status(204).end();
  });

  router.post('/admin/users/:id/revoke', requireSuperAdmin, async (req, res) => {
    const target = await findTarget(prisma, req.params.id as string);
    if (target.role !== 'FACULTY_ADMIN') {
      throw new HttpError(409, 'CONFLICT', 'This user is not a faculty admin.');
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: target.id }, data: { role: 'STUDENT' } }),
      prisma.notification.create({
        data: {
          userId: target.id,
          type: 'ROLE_REVOKED',
          title: 'Admin rights removed',
          body: 'You are now a student account again.',
        },
      }),
    ]);
    res.status(204).end();
  });

  return router;
}
