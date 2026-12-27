import {
  universityEmailSchema,
  type AdminUser,
  type FacultyOption,
  type Me,
} from '@lostfind/shared';
import type { ScimClient } from './asgardeo/scim';
import type { PrismaClient } from './db';
import { forbidden } from './errors';
import type { Faculty, User } from './generated/prisma/client';

/** A user row with its faculty loaded, which every user response needs. */
export type UserWithFaculty = User & { faculty: Faculty | null };

/** No faculty row means either "Other" (the user typed a name) or not filled in yet. */
export const facultyName = (user: UserWithFaculty): FacultyOption | null =>
  (user.faculty?.name ?? (user.facultyOther ? 'Other' : null)) as FacultyOption | null;

/** Row → `GET /me` response. */
export function toMe(user: UserWithFaculty): Me {
  return {
    id: user.id,
    fullName: user.fullName,
    gender: user.gender,
    email: user.email,
    faculty: facultyName(user),
    facultyOther: user.facultyOther,
    degreeProgramme: user.degreeProgramme,
    registrationNo: user.registrationNo,
    photoUrl: user.photoUrl,
    role: user.role,
    pushEnabled: user.pushEnabled,
  };
}

/** Row → one card on the admin's Users screen. */
export function toAdminUser(user: UserWithFaculty): AdminUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    faculty: facultyName(user),
    registrationNo: user.registrationNo,
    role: user.role,
    photoUrl: user.photoUrl,
  };
}

/** The faculty an address belongs to, e.g. "stu.ucsc.cmb.ac.lk" → UCSC; null if not known. */
async function facultyIdFor(prisma: PrismaClient, email: string): Promise<number | null> {
  const domain = email.split('@')[1]!;
  const faculties = await prisma.faculty.findMany({ where: { emailDomain: { not: null } } });
  const match = faculties.find(
    ({ emailDomain }) => domain === emailDomain || domain.endsWith(`.${emailDomain}`),
  );
  return match?.id ?? null;
}

/**
 * Creates the user's row on their first sign-in, or links the row that already has their
 * address (the seeded admin). `sub` comes from a verified token, so the user has just proved
 * they receive mail at the address Asgardeo holds for them.
 *
 * The address must be a university one, and must equal the Asgardeo user name, which never
 * changes. Users can edit their email attribute at Asgardeo; without this check, someone could
 * set it to the admin's address and be linked to the admin's row.
 */
export async function createUserFromSignIn(
  prisma: PrismaClient,
  scim: ScimClient,
  sub: string,
): Promise<UserWithFaculty> {
  const remote = await scim.getUser(sub);
  const address = universityEmailSchema.safeParse(remote?.email);
  if (!remote || !address.success || remote.userName.toLowerCase() !== address.data) {
    throw forbidden('Sign in with your University of Colombo email (ending in .cmb.ac.lk).');
  }
  const email = address.data;

  // The app sends several requests at once after sign-in, so two may get here together. The
  // upsert runs as one database statement, which makes the second one find the first one's row.
  await prisma.user.upsert({
    where: { email },
    update: { asgardeoUserId: sub },
    create: {
      email,
      asgardeoUserId: sub,
      fullName: email.split('@')[0]!,
      facultyId: await facultyIdFor(prisma, email),
    },
  });
  return prisma.user.findUniqueOrThrow({ where: { email }, include: { faculty: true } });
}
