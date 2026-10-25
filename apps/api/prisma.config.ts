import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI settings (migrate, seed, generate).
 *
 * The CLI connects with DIRECT_URL when it is set: Neon's pooled connection (DATABASE_URL,
 * used by the running API) does not suit migrations, which need one long session.
 * `prisma generate` needs no database, so a missing URL is only an error for commands that connect.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '',
  },
});
