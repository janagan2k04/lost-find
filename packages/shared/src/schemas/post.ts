import { z } from 'zod';
import { CATEGORIES, FACULTY_OPTIONS, POST_STATUSES, POST_TYPES } from '../enums';
import { LIMITS } from '../limits';
import { dateSchema, dateTimeSchema, idSchema } from './common';

/**
 * Found and lost posts.
 * The contact number is accepted on create / update but is NEVER part of a list or detail
 * response — it only comes from `POST /posts/:id/reveal-contact` (CLAUDE.md rule).
 */

/** Sri Lankan mobile number, e.g. "071 234 5678" or "0712345678". */
export const contactNumberSchema = z
  .string()
  .trim()
  .regex(/^0\d{2} ?\d{3} ?\d{4}$/, 'Enter a 10-digit number starting with 0');

const postBase = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(LIMITS.titleMax),
  category: z.enum(CATEGORIES, 'Select a category'),
  categoryOther: z.string().trim().max(LIMITS.categoryOtherMax).optional(),
  locationText: z.string().trim().min(1, 'Enter the location').max(LIMITS.locationMax),
  itemDate: z.iso.date('Select the date'), // found date or lost date, YYYY-MM-DD
  photoUrls: z.array(z.string().min(1)).max(LIMITS.photosMax, `Up to ${LIMITS.photosMax} photos`),
  contactNumber: contactNumberSchema,
});

/** "Other" category needs its text field filled. */
const categoryOtherFilled = (v: { category: string; categoryOther?: string }) =>
  v.category !== 'Other' || (v.categoryOther ?? '').length > 0;

/** Found post: faculty required, at least one photo. */
export const createFoundPostSchema = postBase.extend({
  type: z.literal('FOUND'),
  faculty: z.enum(FACULTY_OPTIONS, 'Select the faculty'),
  facultyOther: z.string().trim().max(LIMITS.facultyOtherMax).optional(),
  description: z.string().trim().min(1, 'Enter a description').max(LIMITS.foundDescriptionMax),
  photoUrls: postBase.shape.photoUrls.min(1, 'Add at least one photo'),
});

/** Lost post: no faculty, photos optional. */
export const createLostPostSchema = postBase.extend({
  type: z.literal('LOST'),
  description: z.string().trim().min(1, 'Enter a description').max(LIMITS.lostDescriptionMax),
});

/** "Other" faculty needs its text field filled. Found posts only. */
const facultyOtherFilled = (v: { type: string; faculty?: string; facultyOther?: string }) =>
  v.type !== 'FOUND' || v.faculty !== 'Other' || (v.facultyOther ?? '').length > 0;

const categoryOtherIssue = { message: 'Enter the category', path: ['categoryOther'] };
const facultyOtherIssue = { message: 'Enter the faculty', path: ['facultyOther'] };

/** Body of `POST /posts`. */
export const createPostSchema = z
  .discriminatedUnion('type', [createFoundPostSchema, createLostPostSchema])
  .refine(categoryOtherFilled, categoryOtherIssue)
  .refine(facultyOtherFilled, facultyOtherIssue);

/**
 * The same rules as `createPostSchema`, one schema per post type. The Post Found Item and
 * Post Lost Item forms validate with these, so the app and the API reject exactly the same input.
 */
export const foundPostFormSchema = createFoundPostSchema
  .refine(categoryOtherFilled, categoryOtherIssue)
  .refine(facultyOtherFilled, facultyOtherIssue);
export const lostPostFormSchema = createLostPostSchema.refine(
  categoryOtherFilled,
  categoryOtherIssue,
);

/** Body of `PATCH /posts/:id`. The edit form sends the whole post; the type can't change. */
export const updatePostSchema = createPostSchema;

/** Body of `PATCH /posts/:id/status`. */
export const setPostStatusSchema = z.object({ status: z.enum(POST_STATUSES) });

/** One row in Home / My Posts. No contactNumber. */
export const postSummarySchema = z.object({
  id: idSchema,
  type: z.enum(POST_TYPES),
  title: z.string(),
  category: z.enum(CATEGORIES),
  categoryOther: z.string().nullable(),
  faculty: z.enum(FACULTY_OPTIONS).nullable(), // null for lost posts
  facultyOther: z.string().nullable(),
  locationText: z.string(),
  itemDate: dateSchema,
  description: z.string(),
  status: z.enum(POST_STATUSES),
  thumbnailUrl: z.string().nullable(), // first photo, or null → ItemThumbnail
  createdAt: dateTimeSchema, // Posted Date
  isOwner: z.boolean(),
});

/** Response of `GET /posts/:id`. Still no contactNumber. */
export const postDetailSchema = postSummarySchema.extend({
  photoUrls: z.array(z.string()),
  // The poster's faculty is null until they add it to their profile.
  postedBy: z.object({ fullName: z.string(), faculty: z.string().nullable() }),
});

/** Response of `POST /posts/:id/reveal-contact`. */
export const revealContactResponseSchema = z.object({ contactNumber: z.string() });

/** Query of `GET /posts`. Multi-select filters are arrays. */
export const postListQuerySchema = z.object({
  type: z.enum(POST_TYPES),
  status: z.array(z.enum(POST_STATUSES)).optional(),
  category: z.array(z.enum(CATEGORIES)).optional(),
  faculty: z.array(z.enum(FACULTY_OPTIONS)).optional(), // found posts only
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  mine: z.boolean().optional(),
  cursor: z.string().optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type CreateFoundPostInput = z.infer<typeof createFoundPostSchema>;
export type CreateLostPostInput = z.infer<typeof createLostPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type SetPostStatusInput = z.infer<typeof setPostStatusSchema>;
export type PostSummary = z.infer<typeof postSummarySchema>;
export type PostDetail = z.infer<typeof postDetailSchema>;
export type RevealContactResponse = z.infer<typeof revealContactResponseSchema>;
export type PostListQuery = z.infer<typeof postListQuerySchema>;
