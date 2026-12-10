import { z } from 'zod';

/**
 * Environment variables the API needs, checked once at start-up so a missing value fails
 * the deployment loudly instead of breaking the first request that uses it.
 * Locally they come from apps/api/.env; on Vercel from the project's environment settings.
 */
const envSchema = z.object({
  // Neon's pooled connection string (serverless functions open many short connections).
  DATABASE_URL: z.string().min(1),
  // Neon's direct (unpooled) connection string, used only by migrations and the seed.
  DIRECT_URL: z.string().min(1).optional(),
  // Asgardeo organisation name, as in https://console.asgardeo.io/t/<org>.
  ASGARDEO_ORG: z.string().min(1),
  // Client id of the Mobile application: access tokens must carry it as their audience.
  ASGARDEO_CLIENT_ID: z.string().min(1),
  // Machine-to-machine application used for SCIM2 (create / read / delete users).
  // The secret lives only here, never in the app.
  ASGARDEO_M2M_CLIENT_ID: z.string().min(1),
  ASGARDEO_M2M_CLIENT_SECRET: z.string().min(1),
  // Override for testing against another Asgardeo host; normally derived from the org.
  ASGARDEO_BASE_URL: z.url().optional(),
  // Brevo sends the approved / rejected emails. Without a key the API only logs them.
  BREVO_API_KEY: z.string().min(1).optional(),
  // The sender, which must be verified in Brevo.
  MAIL_FROM_EMAIL: z.email().optional(),
  MAIL_FROM_NAME: z.string().min(1).default('Lost Find'),
});

export type Env = z.infer<typeof envSchema> & { asgardeoBaseUrl: string };

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid or missing environment variables: ${missing}`);
  }
  const env = result.data;
  return {
    ...env,
    asgardeoBaseUrl: env.ASGARDEO_BASE_URL ?? `https://api.asgardeo.io/t/${env.ASGARDEO_ORG}`,
  };
}
