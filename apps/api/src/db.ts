import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

export type { PrismaClient };

/**
 * A Prisma client over node-postgres. On Vercel `connectionString` is Neon's pooled URL,
 * so the many short-lived function instances share Neon's connection pool.
 */
export function createPrisma(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
