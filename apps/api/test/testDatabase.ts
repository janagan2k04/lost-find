import 'dotenv/config';

/**
 * The database the tests use: TEST_DATABASE_URL, or the docker-compose Postgres by default.
 * Tests wipe it, so anything that looks like the real (Neon) database is refused.
 */
export function testDatabaseUrl(): string {
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://lostfind:lostfind@localhost:5433/lostfind_test';
  if (url.includes('neon.tech') || url === process.env.DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL must be a separate, throwaway database, not Neon.');
  }
  return url;
}
