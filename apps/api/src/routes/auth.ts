import {
  registerSchema,
  resendVerificationSchema,
  type RegisterInput,
  type ResendVerificationInput,
} from '@lostfind/shared';
import { Router } from 'express';
import { ScimError, type ScimClient } from '../asgardeo/scim';
import type { PrismaClient } from '../db';
import { HttpError } from '../errors';
import { validate } from '../middleware/validate';
import { syncEmailVerified } from '../users';

/** Matches the app's "Resend link" cooldown. */
const RESEND_COOLDOWN_MS = 60_000;

const emailTaken = () =>
  new HttpError(409, 'CONFLICT', 'This email is already registered.', {
    email: 'This email is already registered.',
  });

/**
 * Finds the faculty row the student picked (null for "Other") and checks the address belongs
 * to it, when we know that faculty's email domain. Sub-domains count, so a UCSC student's
 * "stu.ucsc.cmb.ac.lk" address matches "ucsc.cmb.ac.lk".
 */
async function facultyFor(prisma: PrismaClient, data: RegisterInput) {
  if (data.faculty === 'Other') return null;
  const faculty = await prisma.faculty.findUnique({ where: { name: data.faculty } });
  if (!faculty) {
    throw new HttpError(400, 'VALIDATION', 'Please check the highlighted fields.', {
      faculty: 'Select your faculty',
    });
  }
  const domain = data.email.split('@')[1] ?? '';
  const { emailDomain } = faculty;
  if (emailDomain && domain !== emailDomain && !domain.endsWith(`.${emailDomain}`)) {
    throw new HttpError(400, 'VALIDATION', 'Please check the highlighted fields.', {
      email: `Use your ${faculty.name} email (ending in ${emailDomain})`,
    });
  }
  return faculty;
}

/**
 * Public account routes, mounted before the sign-in middleware.
 *
 * Register creates the Asgardeo user first (Asgardeo keeps the password and sends the
 * verification email), then our `users` row. If saving the row fails, the Asgardeo user is
 * deleted again, so a retry doesn't hit "already registered" for an account we never kept.
 */
export function authRouter(prisma: PrismaClient, scim: ScimClient): Router {
  const router = Router();

  router.post('/auth/register', validate(registerSchema), async (req, res) => {
    const data = req.body as RegisterInput;

    // A rejected student may register again with the same address; anyone else may not.
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing && existing.status !== 'REJECTED') throw emailTaken();

    const faculty = await facultyFor(prisma, data);

    let remote;
    try {
      remote = await scim.createUser({
        email: data.email,
        password: data.password,
        fullName: data.fullName,
      });
    } catch (e) {
      // Asgardeo already has this address, e.g. from a registration whose cleanup failed.
      if (e instanceof ScimError && e.status === 409) throw emailTaken();
      throw e;
    }

    const fields = {
      fullName: data.fullName,
      gender: data.gender,
      facultyId: faculty?.id ?? null,
      facultyOther: faculty ? null : (data.facultyOther ?? null),
      degreeProgramme: data.degreeProgramme,
      registrationNo: data.registrationNo,
      asgardeoUserId: remote.id,
      status: 'PENDING_EMAIL' as const,
    };

    try {
      if (existing) {
        // Reuse the rejected row and clear what belonged to the earlier attempt.
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            ...fields,
            role: 'STUDENT',
            emailVerifiedAt: null,
            approvedById: null,
            approvedAt: null,
          },
        });
      } else {
        await prisma.user.create({ data: { ...fields, email: data.email } });
      }
    } catch (e) {
      // Best effort: the original error is the one worth reporting.
      await scim.deleteUser(remote.id).catch((cleanup) => console.error(cleanup));
      throw e;
    }

    // Nothing to return: the app moves on to "Check your email".
    res.status(201).end();
  });

  // When each address last asked for a resend, so one address can't be used to flood an
  // inbox. Kept per server instance, which is enough to stop repeated taps and simple scripts.
  const lastResend = new Map<string, number>();

  /**
   * Resend verification. The answer is always the same 202, whether or not the address is
   * registered or still waiting, so it can't be used to find out who has an account.
   */
  router.post('/auth/resend-verification', validate(resendVerificationSchema), async (req, res) => {
    const { email } = req.body as ResendVerificationInput;
    const now = Date.now();
    const tooSoon = now - (lastResend.get(email) ?? 0) < RESEND_COOLDOWN_MS;

    if (!tooSoon) {
      lastResend.set(email, now);
      try {
        const user = await prisma.user.findUnique({
          where: { email },
          include: { faculty: true },
        });
        if (user?.status === 'PENDING_EMAIL') {
          // Someone who verified meanwhile is moved on instead of being emailed again.
          const current = await syncEmailVerified(prisma, scim, user);
          if (current.status === 'PENDING_EMAIL') await scim.resendVerification(email);
        }
      } catch (e) {
        // Logged for us; the caller still gets the usual answer.
        console.error(e);
      }
    }

    res.status(202).end();
  });

  return router;
}
