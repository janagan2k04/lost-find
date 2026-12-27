import { startSignInSchema, type StartSignInInput } from '@lostfind/shared';
import { Router } from 'express';
import { ScimError, type ScimClient } from '../asgardeo/scim';
import { HttpError } from '../errors';
import { validate } from '../middleware/validate';

/**
 * How many new accounts one IP address may create in a window. Generous, because many students
 * share the campus network's address; people who already have an account are never limited.
 */
const MAX_NEW_ACCOUNTS = 50;
const WINDOW_MS = 10 * 60_000;

/** Counts new accounts per IP. Kept per server instance, which is enough to slow down scripts. */
function newAccountLimiter() {
  const counts = new Map<string, { count: number; resetAt: number }>();
  return (ip: string) => {
    const now = Date.now();
    for (const [key, entry] of counts) if (entry.resetAt <= now) counts.delete(key);
    const entry = counts.get(ip) ?? { count: 0, resetAt: now + WINDOW_MS };
    if (entry.count >= MAX_NEW_ACCOUNTS) {
      throw new HttpError(429, 'RATE_LIMITED', 'Too many attempts. Please try again later.');
    }
    entry.count += 1;
    counts.set(ip, entry);
  };
}

/**
 * `POST /auth/start` — public, called by the Login screen before it asks Asgardeo to email a
 * code. Asgardeo only emails people it knows, so a university address that is new gets its
 * Asgardeo user here. The answer is the same for new and existing addresses.
 *
 * Nothing is saved in our database yet: the `users` row is created once the code is confirmed.
 */
export function authRouter(scim: ScimClient): Router {
  const router = Router();
  const countNewAccount = newAccountLimiter();

  router.post('/auth/start', validate(startSignInSchema), async (req, res) => {
    const { email } = req.body as StartSignInInput;
    if (!(await scim.findUserByEmail(email))) {
      countNewAccount(req.ip ?? '');
      try {
        await scim.createUser(email);
      } catch (e) {
        // 409: a second tap on the button created the user a moment ago.
        if (!(e instanceof ScimError && e.status === 409)) throw e;
      }
    }
    res.status(204).end();
  });

  return router;
}
