import { z } from 'zod';
import { FACULTY_OPTIONS, GENDERS } from '../enums';
import { LIMITS } from '../limits';

/**
 * Sign-in, registration, verification and password changes. The app sends passwords to
 * Asgardeo only; these schemas let forms check them first.
 */

/** University addresses only, e.g. 2024cs086@stu.ucsc.cmb.ac.lk. */
export const universityEmailSchema = z
  .string()
  .trim()
  .toLowerCase() // trim / lower-case first, so " 2024CS086@... " still validates
  .pipe(
    z.email('Enter a valid email address').refine((email) => email.endsWith('.cmb.ac.lk'), {
      message: 'Use your University of Colombo email (ending in .cmb.ac.lk)',
    }),
  );

/**
 * The password policy set in the Asgardeo console (Login & Registration → Password Validation).
 * Asgardeo has the final say; these let forms show the same checklist and catch mistakes early.
 * Keep them in step with the console.
 */
export const PASSWORD_RULES = [
  {
    label: `${LIMITS.passwordMin} to ${LIMITS.passwordMax} characters`,
    error: `Use ${LIMITS.passwordMin} to ${LIMITS.passwordMax} characters`,
    test: (p: string) => p.length >= LIMITS.passwordMin && p.length <= LIMITS.passwordMax,
  },
  { label: 'At least 1 number', error: 'Add at least 1 number', test: (p: string) => /\d/.test(p) },
  {
    label: 'At least 1 uppercase letter',
    error: 'Add at least 1 uppercase letter',
    test: (p: string) => /[A-Z]/.test(p),
  },
  {
    label: 'At least 1 lowercase letter',
    error: 'Add at least 1 lowercase letter',
    test: (p: string) => /[a-z]/.test(p),
  },
] as const;

/** A new password (Register, Forgot Password). The message names the first rule it breaks. */
export const passwordSchema = z.string().superRefine((password, ctx) => {
  const broken = PASSWORD_RULES.find((rule) => !rule.test(password));
  if (broken) ctx.addIssue({ code: 'custom', message: broken.error });
});

/**
 * The Login form. The app sends these straight to Asgardeo, never to our API. The password
 * rules are only checked at registration: an older password must still be accepted here.
 */
export const signInSchema = z.object({
  email: universityEmailSchema,
  password: z.string().min(1, 'Enter your password'),
});

/** The Change Password form. Asgardeo checks the current password itself. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: 'Choose a password different from your current one',
    path: ['newPassword'],
  });

/** Body of `POST /auth/register` and the Register form. */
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

export type SignInInput = z.infer<typeof signInSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
