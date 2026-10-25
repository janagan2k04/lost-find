import 'dotenv/config';
import { asgardeoScimClient } from '../src/asgardeo/scim';
import { createPrisma } from '../src/db';
import { loadEnv } from '../src/env';
import { seed } from '../src/seed';

/** `npm run db:seed`: faculties and the Super Admin, from the values in apps/api/.env. */
const env = loadEnv();
const prisma = createPrisma(env.DIRECT_URL ?? env.DATABASE_URL);

try {
  const result = await seed(
    prisma,
    asgardeoScimClient({
      baseUrl: env.asgardeoBaseUrl,
      clientId: env.ASGARDEO_M2M_CLIENT_ID,
      clientSecret: env.ASGARDEO_M2M_CLIENT_SECRET,
    }),
    process.env,
  );
  console.log(`Seeded ${result.faculties} faculties.`);
  console.log(
    result.superAdmin.asgardeo === 'created'
      ? `Created Super Admin ${result.superAdmin.email} in Asgardeo; open the verification email before signing in.`
      : `Linked Super Admin ${result.superAdmin.email} to the existing Asgardeo user.`,
  );
} finally {
  await prisma.$disconnect();
}
