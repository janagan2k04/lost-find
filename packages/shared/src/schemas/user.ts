import { z } from 'zod';
import { FACULTY_OPTIONS, GENDERS, ROLES } from '../enums';
import { LIMITS } from '../limits';
import { idSchema } from './common';

/**
 * Response of `GET /me`: the signed-in user's profile. The account is created from the email
 * address alone, so the other details are null until the user fills them in on Edit Profile.
 */
export const meSchema = z.object({
  id: idSchema,
  fullName: z.string(),
  gender: z.enum(GENDERS).nullable(),
  email: z.string(),
  faculty: z.enum(FACULTY_OPTIONS).nullable(),
  facultyOther: z.string().nullable(),
  degreeProgramme: z.string().nullable(),
  registrationNo: z.string().nullable(),
  photoUrl: z.string().nullable(), // null → the app shows initials
  role: z.enum(ROLES),
  pushEnabled: z.boolean(),
});

/** Optional text: an empty field clears the saved value. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((text) => text || null);

/** Body of `PATCH /me`. The email and the role can't be changed by the user. */
export const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Enter your full name').max(LIMITS.fullNameMax),
    gender: z.enum(GENDERS).nullable(),
    faculty: z.enum(FACULTY_OPTIONS).nullable(),
    facultyOther: optionalText(LIMITS.facultyOtherMax),
    degreeProgramme: optionalText(LIMITS.degreeProgrammeMax),
    registrationNo: optionalText(LIMITS.registrationNoMax),
    photoUrl: z.string().nullable(), // null removes the photo
    pushEnabled: z.boolean(),
  })
  .partial()
  .refine((v) => v.faculty !== 'Other' || !!v.facultyOther, {
    message: 'Enter your faculty',
    path: ['facultyOther'],
  });

export type Me = z.infer<typeof meSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
