import { afterAll } from 'vitest';
import { testPrisma } from './helpers';

// Each test file gets its own Prisma client; close it so the worker can exit.
afterAll(async () => {
  await testPrisma.$disconnect();
});
