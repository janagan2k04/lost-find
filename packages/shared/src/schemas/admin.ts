import { z } from 'zod';
import { FACULTY_OPTIONS, ROLES } from '../enums';
import { dateSchema, dateTimeSchema, idSchema } from './common';

/**
 * Admin screens (FR02, FR07–FR09). The API checks the role on every route;
 * a faculty admin only ever gets their own faculty's data.
 */

/** One card on Pending Registrations. */
export const pendingRegistrationSchema = z.object({
  id: idSchema,
  fullName: z.string(),
  registrationNo: z.string(),
  degreeProgramme: z.string(),
  email: z.string(),
  faculty: z.enum(FACULTY_OPTIONS),
  facultyOther: z.string().nullable(),
  requestedAt: dateTimeSchema, // when the email was verified
});

/** Query of `GET /admin/registrations`. The filters are super admin only. */
export const registrationListQuerySchema = z.object({
  faculty: z.array(z.enum(FACULTY_OPTIONS)).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  cursor: z.string().optional(),
});

/** One card on Manage Users. */
export const adminUserSchema = z.object({
  id: idSchema,
  fullName: z.string(),
  email: z.string(),
  faculty: z.enum(FACULTY_OPTIONS),
  registrationNo: z.string(),
  role: z.enum(ROLES),
  photoUrl: z.string().nullable(),
});

/** Query of `GET /admin/users`. `role` picks the Students or Faculty Admins tab. */
export const userListQuerySchema = z.object({
  role: z.enum(['STUDENT', 'FACULTY_ADMIN']),
  faculty: z.array(z.enum(FACULTY_OPTIONS)).optional(),
  q: z.string().trim().optional(), // name, email or registration number
  cursor: z.string().optional(),
});

export type PendingRegistration = z.infer<typeof pendingRegistrationSchema>;
export type RegistrationListQuery = z.infer<typeof registrationListQuerySchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
