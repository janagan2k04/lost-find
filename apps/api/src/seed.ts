import { FACULTIES, GENDERS, universityEmailSchema } from '@lostfind/shared';
import { z } from 'zod';
import type { PrismaClient } from './db';

/**
 * Known address domains, used to fill in a new user's faculty. Student addresses are subdomains
 * (2024cs086@stu.ucsc.cmb.ac.lk), so the domain is matched as a suffix.
 */
export const FACULTY_EMAIL_DOMAINS: Partial<Record<(typeof FACULTIES)[number], string>> = {
  UCSC: 'ucsc.cmb.ac.lk',
};

/**
 * The admin's details, from environment variables. The admin is a normal student account with a
 * university address and signs in like everyone else, with an emailed code.
 */
const adminSchema = z.object({
  ADMIN_EMAIL: universityEmailSchema,
  ADMIN_FULL_NAME: z.string().trim().min(1),
  ADMIN_GENDER: z.enum(GENDERS),
  ADMIN_FACULTY: z.enum(FACULTIES),
  ADMIN_DEGREE_PROGRAMME: z.string().trim().min(1),
  ADMIN_REGISTRATION_NO: z.string().trim().min(1),
});

export interface SeedResult {
  faculties: number;
  adminEmail: string;
}

/**
 * Idempotent: safe to run again. Faculties are added if missing (existing rows are left as
 * they are), and the admin's row is created or brought back to the ADMIN role. The row is linked
 * to the Asgardeo user on the admin's first sign-in.
 */
export async function seed(prisma: PrismaClient, source: NodeJS.ProcessEnv): Promise<SeedResult> {
  const parsed = adminSchema.safeParse(source);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => `${i.path.join('.')} (${i.message})`);
    throw new Error(`Admin variables missing or invalid: ${fields.join(', ')}`);
  }
  const admin = parsed.data;

  for (const name of FACULTIES) {
    await prisma.faculty.upsert({
      where: { name },
      update: {},
      create: { name, emailDomain: FACULTY_EMAIL_DOMAINS[name] ?? null },
    });
  }

  const faculty = await prisma.faculty.findUniqueOrThrow({ where: { name: admin.ADMIN_FACULTY } });
  const fields = {
    fullName: admin.ADMIN_FULL_NAME,
    gender: admin.ADMIN_GENDER,
    facultyId: faculty.id,
    facultyOther: null,
    degreeProgramme: admin.ADMIN_DEGREE_PROGRAMME,
    registrationNo: admin.ADMIN_REGISTRATION_NO,
    role: 'ADMIN',
  } as const;
  await prisma.user.upsert({
    where: { email: admin.ADMIN_EMAIL },
    update: fields,
    create: { ...fields, email: admin.ADMIN_EMAIL },
  });

  return { faculties: FACULTIES.length, adminEmail: admin.ADMIN_EMAIL };
}
