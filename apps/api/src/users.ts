import type { FacultyOption, Me } from '@lostfind/shared';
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
