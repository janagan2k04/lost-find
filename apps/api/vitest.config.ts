import { defineConfig } from 'vitest/config';

/**
 * API tests run against a separate Postgres database (TEST_DATABASE_URL), never Neon.
 * Files run one at a time because they share that database.
 */
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/globalSetup.ts'],
    setupFiles: ['test/setup.ts'],
    fileParallelism: false,
  },
});
