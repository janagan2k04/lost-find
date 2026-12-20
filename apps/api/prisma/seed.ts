import 'dotenv/config';
import { createPrisma } from '../src/db';
import { loadEnv } from '../src/env';
import { seed } from '../src/seed';

/** `npm run db:seed`: faculties and the admin, from the values in apps/api/.env. */
const env = loadEnv();
const prisma = createPrisma(env.DIRECT_URL ?? env.DATABASE_URL);

try {
  const result = await seed(prisma, process.env);
  console.log(`Seeded ${result.faculties} faculties. ${result.adminEmail} is the admin.`);
} finally {
  await prisma.$disconnect();
}
