import type { AdminUser, FacultyOption, Me, PendingRegistration } from '@lostfind/shared';
import type { ScimClient } from './asgardeo/scim';
import type { PrismaClient } from './db';
import type { Faculty, User } from './generated/prisma/client';

/** A user row with its faculty loaded, which every user response needs. */
export type UserWithFaculty = User & { faculty: Faculty | null };

/** Users with no faculty row picked "Other" when registering. */
export const facultyName = (user: UserWithFaculty): FacultyOption =>
  (user.faculty?.name ?? 'Other') as FacultyOption;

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
    status: user.status,
    pushEnabled: user.pushEnabled,
  };
}

/** Row → one card on Pending Registrations. */
export function toPendingRegistration(user: UserWithFaculty): PendingRegistration {
  return {
    id: user.id,
    fullName: user.fullName,
    registrationNo: user.registrationNo,
    degreeProgramme: user.degreeProgramme,
    email: user.email,
    faculty: facultyName(user),
    facultyOther: user.facultyOther,
    // "Requested" is when the student finished verifying, i.e. when the admin's work starts.
    requestedAt: (user.emailVerifiedAt ?? user.createdAt).toISOString(),
  };
}

/** Row → one card on Manage Users. */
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

/**
 * Asgardeo doesn't tell us when a student clicks the verification link, so a PENDING_EMAIL
 * user is checked against Asgardeo and moved on to PENDING_APPROVAL once verified.
 * Returns the row as it is now.
 */
export async function syncEmailVerified(
  prisma: PrismaClient,
  scim: ScimClient,
  user: UserWithFaculty,
): Promise<UserWithFaculty> {
  if (user.status !== 'PENDING_EMAIL' || !user.asgardeoUserId) return user;
  const remote = await scim.getUser(user.asgardeoUserId);
  if (!remote?.emailVerified) return user;
  return prisma.user.update({
    where: { id: user.id },
    data: { status: 'PENDING_APPROVAL', emailVerifiedAt: new Date() },
    include: { faculty: true },
  });
}
