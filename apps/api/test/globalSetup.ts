import { execSync } from 'node:child_process';
import { testDatabaseUrl } from './testDatabase';

/**
 * Runs once before all test files: applies the migrations to the test database, so the tests
 * run against exactly the schema that will be deployed to Neon. The docker-compose database
 * starts empty every time it is brought up; if a migration file is edited, recreate it with
 * `npm run db:test:down` then `db:test:up`.
 */
export default function setup() {
  const url = testDatabaseUrl();
  try {
    execSync('npx prisma migrate deploy', {
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
      stdio: 'pipe',
    });
  } catch (err) {
    const output = String((err as { stderr?: Buffer; stdout?: Buffer }).stdout ?? err);
    throw new Error(
      `Could not prepare the test database at ${url}.\n` +
        'Start it with `npm run db:test:up --workspace apps/api` (needs Docker running).\n\n' +
        output,
    );
  }
}
