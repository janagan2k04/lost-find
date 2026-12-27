import { z } from 'zod';
import { LIMITS } from '../limits';

/**
 * Sign-in: a university email address, then the code Asgardeo emails to it. There are no
 * passwords and no registration; an account is created on the first sign-in.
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

/** Body of `POST /auth/start` and the first step of the Login form. */
export const startSignInSchema = z.object({ email: universityEmailSchema });

/** The second step of the Login form. The app sends the code to Asgardeo, never to our API. */
export const signInCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d{${LIMITS.signInCodeLength}}$`),
      `Enter the ${LIMITS.signInCodeLength}-digit code`,
    ),
});

export type StartSignInInput = z.infer<typeof startSignInSchema>;
export type SignInCodeInput = z.infer<typeof signInCodeSchema>;
