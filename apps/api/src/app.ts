import express, { type Express } from 'express';
import helmet from 'helmet';
import type { ScimClient } from './asgardeo/scim';
import type { VerifyToken } from './auth/tokens';
import type { PrismaClient } from './db';
import type { Mailer } from './mail/mailer';
import { authenticate, loadUser, requireApproved } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { facultiesRouter } from './routes/faculties';
import { healthRouter } from './routes/health';
import { meRouter } from './routes/me';
import { notificationsRouter } from './routes/notifications';

/** Everything the routes talk to. Tests pass a test database, local tokens and fakes. */
export interface AppDeps {
  prisma: PrismaClient;
  verifyToken: VerifyToken;
  scim: ScimClient;
  mailer: Mailer;
}

export function createApp({ prisma, verifyToken, scim, mailer }: AppDeps): Express {
  const app = express();

  // Behind Vercel's proxy: trust its X-Forwarded-For so per-IP rate limits see the real client.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  // Photos go straight to Vercel Blob, so request bodies are small JSON.
  app.use(express.json({ limit: '100kb' }));

  const v1 = express.Router();

  // Public.
  v1.use(healthRouter(prisma));
  v1.use(authRouter(prisma, scim));

  // Signed in, any account state: /me answers "waiting" or "rejected" itself.
  v1.use(authenticate(verifyToken), loadUser(prisma));
  v1.use(meRouter(prisma, scim));

  // Everything below needs an approved account; admin routes also check the role.
  v1.use(requireApproved);
  v1.use(facultiesRouter(prisma));
  v1.use(notificationsRouter(prisma));
  v1.use(adminRouter(prisma, scim, mailer));

  app.use('/api/v1', v1);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
