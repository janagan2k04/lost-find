import { z } from 'zod';
import { ACCOUNT_STATUSES, FACULTY_OPTIONS, GENDERS, ROLES } from '../enums';
import { LIMITS } from '../limits';
import { idSchema } from './common';

/**
 * Response of `GET /me`: the signed-in user's profile.
 * Faculty, degree programme, registration number and email are locked after approval (PLAN.md 9.14).
 */
export const meSchema = z.object({
  id: idSchema,
  fullName: z.string(),
  gender: z.enum(GENDERS),
  email: z.string(),
  faculty: z.enum(FACULTY_OPTIONS),
  facultyOther: z.string().nullable(),
  degreeProgramme: z.string(),
  registrationNo: z.string(),
  photoUrl: z.string().nullable(), // null → the app shows initials
  role: z.enum(ROLES),
  status: z.enum(ACCOUNT_STATUSES),
  pushEnabled: z.boolean(),
});

/** Body of `PATCH /me`. Only these fields can be changed by the user. */
export const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Enter your full name').max(LIMITS.fullNameMax),
    gender: z.enum(GENDERS),
    photoUrl: z.string().nullable(), // null removes the photo
    pushEnabled: z.boolean(),
  })
  .partial();

export type Me = z.infer<typeof meSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
