import { createApp } from './app';
import { asgardeoScimClient } from './asgardeo/scim';
import { asgardeoTokenVerifier } from './auth/tokens';
import { createPrisma } from './db';
import { loadEnv } from './env';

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
  });
}
