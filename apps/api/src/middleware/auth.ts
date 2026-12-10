import type { RequestHandler, Response } from 'express';
import type { TokenClaims, VerifyToken } from '../auth/tokens';
import type { PrismaClient } from '../db';
import { HttpError, forbidden, unauthenticated } from '../errors';
import type { UserWithFaculty } from '../users';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      claims?: TokenClaims;
      user?: UserWithFaculty;
    }
  }
}

/**
 * Requires a valid Asgardeo access token in `Authorization: Bearer <token>`.
 * Any failure (missing, expired, wrong audience, bad signature) is the same 401, so the
 * app just signs in again.
 */
export function authenticate(verifyToken: VerifyToken): RequestHandler {
  return async (req, res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) return next(unauthenticated());
    try {
      res.locals.claims = await verifyToken(token);
    } catch {
      return next(unauthenticated('Your session has ended. Please sign in again.'));
    }
    next();
  };
}

/**
 * Loads the caller's `users` row by the token's `sub`. A valid token is not enough on its own:
 * someone with an Asgardeo account but no Lost Find registration gets 403 NOT_REGISTERED.
 */
export function loadUser(prisma: PrismaClient): RequestHandler {
  return async (_req, res, next) => {
    const user = await prisma.user.findUnique({
      where: { asgardeoUserId: res.locals.claims!.sub },
      include: { faculty: true },
    });
    if (!user) {
      return next(
        new HttpError(403, 'NOT_REGISTERED', 'No Lost Find account was found for this sign-in.'),
      );
    }
    res.locals.user = user;
    next();
  };
}

/** The 403 an account gets when it can't use the app yet; null when it is approved. */
export function accountBlock(user: UserWithFaculty): HttpError | null {
  switch (user.status) {
    case 'APPROVED':
      return null;
    case 'REJECTED':
      return new HttpError(
        403,
        'REJECTED',
        'Your registration was rejected. You may register again.',
      );
    default:
      // PENDING_EMAIL reaches here only if Asgardeo let an unverified user sign in;
      // either way, the student is waiting on something before they can use the app.
      return new HttpError(
        403,
        'PENDING_APPROVAL',
        'Your registration is waiting for admin approval.',
      );
  }
}

/** Every route except /auth/* and GET /me needs an approved account. */
export const requireApproved: RequestHandler = (_req, res, next) => {
  next(accountBlock(currentUser(res)) ?? undefined);
};

/** Faculty admins and the super admin. Mounted after requireApproved. */
export const requireAdmin: RequestHandler = (_req, res, next) => {
  next(currentUser(res).role === 'STUDENT' ? forbidden('Admins only.') : undefined);
};

/** The super admin only. Mounted after requireApproved. */
export const requireSuperAdmin: RequestHandler = (_req, res, next) => {
  next(currentUser(res).role !== 'SUPER_ADMIN' ? forbidden('Super admin only.') : undefined);
};

/** The signed-in user, set by loadUser. */
export function currentUser(res: Response): UserWithFaculty {
  const user = res.locals.user;
  if (!user) throw new Error('currentUser() used on a route without loadUser.');
  return user;
}
