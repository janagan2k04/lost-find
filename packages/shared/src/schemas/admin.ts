import { z } from 'zod';
import { FACULTY_OPTIONS, ROLES } from '../enums';
import { idSchema } from './common';

/** Admin screens. The API checks the role on every route. */

/** One card on the Users screen. */
export const adminUserSchema = z.object({
  id: idSchema,
  fullName: z.string(),
  email: z.string(),
  faculty: z.enum(FACULTY_OPTIONS).nullable(),
  registrationNo: z.string().nullable(),
  role: z.enum(ROLES),
  photoUrl: z.string().nullable(),
});

/** Query of `GET /admin/users`. */
export const userListQuerySchema = z.object({
  faculty: z.array(z.enum(FACULTY_OPTIONS)).optional(),
  q: z.string().trim().optional(), // name, email or registration number
  cursor: z.string().optional(),
});

export type AdminUser = z.infer<typeof adminUserSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
