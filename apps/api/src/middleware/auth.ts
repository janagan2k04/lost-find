import type { RequestHandler, Response } from 'express';
import type { TokenClaims, VerifyToken } from '../auth/tokens';
import type { ScimClient } from '../asgardeo/scim';
import type { PrismaClient } from '../db';
import { forbidden, unauthenticated } from '../errors';
import { createUserFromSignIn, type UserWithFaculty } from '../users';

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
 * Loads the caller's `users` row by the token's `sub`. On someone's first request there is no
 * row yet, so it is created: signing in is all it takes to have an account.
 */
export function loadUser(prisma: PrismaClient, scim: ScimClient): RequestHandler {
  return async (_req, res, next) => {
    const { sub } = res.locals.claims!;
    const user = await prisma.user.findUnique({
      where: { asgardeoUserId: sub },
      include: { faculty: true },
    });
    res.locals.user = user ?? (await createUserFromSignIn(prisma, scim, sub));
    next();
  };
}

/** Admins only. Mounted after loadUser. */
export const requireAdmin: RequestHandler = (_req, res, next) => {
  next(currentUser(res).role === 'ADMIN' ? undefined : forbidden('Admins only.'));
};

/** The signed-in user, set by loadUser. */
export function currentUser(res: Response): UserWithFaculty {
  const user = res.locals.user;
  if (!user) throw new Error('currentUser() used on a route without loadUser.');
  return user;
}
