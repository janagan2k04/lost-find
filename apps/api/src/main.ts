import { createApp } from './app';
import { asgardeoScimClient } from './asgardeo/scim';
import { asgardeoTokenVerifier } from './auth/tokens';
import { createPrisma } from './db';
import { loadEnv } from './env';
import { brevoMailer, logMailer } from './mail/mailer';

/** Builds the app with the real Neon database and Asgardeo, from environment variables. */
export function createProductionApp() {
  const env = loadEnv();
  return createApp({
    prisma: createPrisma(env.DATABASE_URL),
    verifyToken: asgardeoTokenVerifier(env.asgardeoBaseUrl, env.ASGARDEO_CLIENT_ID),
    scim: asgardeoScimClient({
      baseUrl: env.asgardeoBaseUrl,
      clientId: env.ASGARDEO_M2M_CLIENT_ID,
      clientSecret: env.ASGARDEO_M2M_CLIENT_SECRET,
    }),
    mailer:
      env.BREVO_API_KEY && env.MAIL_FROM_EMAIL
        ? brevoMailer({
            apiKey: env.BREVO_API_KEY,
            from: { email: env.MAIL_FROM_EMAIL, name: env.MAIL_FROM_NAME },
          })
        : logMailer,
  });
}
