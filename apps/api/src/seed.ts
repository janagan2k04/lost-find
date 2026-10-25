import { FACULTIES, GENDERS, passwordSchema, universityEmailSchema } from '@lostfind/shared';
import { z } from 'zod';
import type { ScimClient } from './asgardeo/scim';
import type { PrismaClient } from './db';

/**
 * Known address domains. Any `.cmb.ac.lk` address is accepted for now; a domain stored here
 * lets a stricter per-faculty check be added later. Student addresses are subdomains
 * (2024cs086@stu.ucsc.cmb.ac.lk), so the domain is matched as a suffix.
 */
const FACULTY_EMAIL_DOMAINS: Partial<Record<(typeof FACULTIES)[number], string>> = {
  UCSC: 'ucsc.cmb.ac.lk',
};

/**
 * The Super Admin's details, from environment variables. The Super Admin is a normal
 * student account with a university address. The password is only sent to Asgardeo when
 * the Asgardeo user doesn't exist yet; it is never stored.
 */
const superAdminSchema = z.object({
  SUPER_ADMIN_EMAIL: universityEmailSchema,
  SUPER_ADMIN_FULL_NAME: z.string().trim().min(1),
  SUPER_ADMIN_GENDER: z.enum(GENDERS),
  SUPER_ADMIN_FACULTY: z.enum(FACULTIES),
  SUPER_ADMIN_DEGREE_PROGRAMME: z.string().trim().min(1),
  SUPER_ADMIN_REGISTRATION_NO: z.string().trim().min(1),
  SUPER_ADMIN_PASSWORD: passwordSchema.optional(),
});

export interface SeedResult {
  faculties: number;
  superAdmin: { email: string; asgardeo: 'created' | 'linked' };
}

/**
 * Idempotent: safe to run again. Faculties are added if missing (existing rows are left as
 * they are), and the Super Admin row is created or brought back to SUPER_ADMIN / APPROVED and
 * linked to the Asgardeo user with the same email.
 */
export async function seed(
  prisma: PrismaClient,
  scim: ScimClient,
  source: NodeJS.ProcessEnv,
): Promise<SeedResult> {
  const parsed = superAdminSchema.safeParse(source);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => `${i.path.join('.')} (${i.message})`);
    throw new Error(`Super Admin variables missing or invalid: ${fields.join(', ')}`);
  }
  const admin = parsed.data;

  for (const name of FACULTIES) {
    await prisma.faculty.upsert({
      where: { name },
      update: {},
      create: { name, emailDomain: FACULTY_EMAIL_DOMAINS[name] ?? null },
    });
  }

  // Link an existing Asgardeo user (e.g. created by hand in the console) or create one.
  let remote = await scim.findUserByEmail(admin.SUPER_ADMIN_EMAIL);
  const asgardeo = remote ? 'linked' : 'created';
  if (!remote) {
    if (!admin.SUPER_ADMIN_PASSWORD) {
      throw new Error(
        `No Asgardeo user for ${admin.SUPER_ADMIN_EMAIL}. Set SUPER_ADMIN_PASSWORD to create one.`,
      );
    }
    remote = await scim.createUser({
      email: admin.SUPER_ADMIN_EMAIL,
      password: admin.SUPER_ADMIN_PASSWORD,
      fullName: admin.SUPER_ADMIN_FULL_NAME,
    });
  }

  const faculty = await prisma.faculty.findUniqueOrThrow({
    where: { name: admin.SUPER_ADMIN_FACULTY },
  });
  const now = new Date();
  const fields = {
    fullName: admin.SUPER_ADMIN_FULL_NAME,
    gender: admin.SUPER_ADMIN_GENDER,
    facultyId: faculty.id,
    facultyOther: null,
    degreeProgramme: admin.SUPER_ADMIN_DEGREE_PROGRAMME,
    registrationNo: admin.SUPER_ADMIN_REGISTRATION_NO,
    asgardeoUserId: remote.id,
    role: 'SUPER_ADMIN',
    status: 'APPROVED',
  } as const;
  await prisma.user.upsert({
    where: { email: admin.SUPER_ADMIN_EMAIL },
    update: fields,
    create: { ...fields, email: admin.SUPER_ADMIN_EMAIL, emailVerifiedAt: now, approvedAt: now },
  });

  return {
    faculties: FACULTIES.length,
    superAdmin: { email: admin.SUPER_ADMIN_EMAIL, asgardeo },
  };
}
