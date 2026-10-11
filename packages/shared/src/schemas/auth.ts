import { z } from 'zod';
import { FACULTY_OPTIONS, GENDERS } from '../enums';
import { LIMITS } from '../limits';

/**
 * Registration and verification (FR01).
 *
 * There are no login, forgot-password or change-password schemas: Asgardeo handles
 * those on its own pages (PLAN.md section 2.1).
 */

/** University addresses only, e.g. 2024cs086@stu.ucsc.cmb.ac.lk (PLAN.md 9.3). */
export const universityEmailSchema = z
  .string()
  .trim()
  .toLowerCase() // trim / lower-case first, so " 2024CS086@... " still validates
  .pipe(
    z.email('Enter a valid email address').refine((email) => email.endsWith('.cmb.ac.lk'), {
      message: 'Use your University of Colombo email (ending in .cmb.ac.lk)',
    }),
  );

export const passwordSchema = z
  .string()
  .min(LIMITS.passwordMin, `At least ${LIMITS.passwordMin} characters`)
  .max(LIMITS.passwordMax, `At most ${LIMITS.passwordMax} characters`);

/** Body of `POST /auth/register` and the Register form (03-register.svg). */
export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Enter your full name').max(LIMITS.fullNameMax),
    gender: z.enum(GENDERS, 'Select your gender'),
    faculty: z.enum(FACULTY_OPTIONS, 'Select your faculty'),
    facultyOther: z.string().trim().max(LIMITS.facultyOtherMax).optional(),
    degreeProgramme: z
      .string()
      .trim()
      .min(1, 'Enter your degree programme')
      .max(LIMITS.degreeProgrammeMax),
    registrationNo: z
      .string()
      .trim()
      .min(1, 'Enter your registration number')
      .max(LIMITS.registrationNoMax),
    email: universityEmailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    termsAccepted: z.literal(true, 'Accept the Terms and Conditions to continue'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((v) => v.faculty !== 'Other' || (v.facultyOther ?? '').length > 0, {
    message: 'Enter your faculty',
    path: ['facultyOther'],
  });

/** Body of `POST /auth/resend-verification`. The response is always the same. */
export const resendVerificationSchema = z.object({ email: universityEmailSchema });

export type RegisterInput = z.infer<typeof registerSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
