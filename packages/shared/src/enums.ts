/**
 * Fixed value lists shared by the mobile app and the API.
 * Changing a value here changes the API contract.
 */

/** Faculties of the University of Colombo. "Other" is offered separately in the forms. */
export const FACULTIES = [
  'Arts',
  'UCSC',
  'Management and Finance',
  'Law',
  'Science',
  'Medical',
  'Nursing',
  'Technology',
] as const;

/** Faculty choices in dropdowns: the faculties plus "Other", which opens a text field. */
export const FACULTY_OPTIONS = [...FACULTIES, 'Other'] as const;

/** Item categories. "Other" opens a text field. */
export const CATEGORIES = [
  'Wallet',
  'Phone',
  'Keys',
  'Books',
  'ID Card',
  'Bag',
  'Documents',
  'Other',
] as const;

/** Roles. Stored in Neon and checked by the API, never in Asgardeo. */
export const ROLES = ['STUDENT', 'ADMIN'] as const;

/** Gender options on the edit-profile form. */
export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;

export const POST_TYPES = ['FOUND', 'LOST'] as const;

/** Found posts are Active or Returned; lost posts are Active or Found. */
export const FOUND_STATUSES = ['ACTIVE', 'RETURNED'] as const;
export const LOST_STATUSES = ['ACTIVE', 'FOUND'] as const;
export const POST_STATUSES = ['ACTIVE', 'RETURNED', 'FOUND'] as const;

/** Notification kinds shown on the Notifications tab. */
export const NOTIFICATION_TYPES = ['GENERAL'] as const;

/** Every error code the API (and the mock) can return in `ApiError.code`. */
export const ERROR_CODES = [
  'VALIDATION', // 400, see fieldErrors
  'UNAUTHENTICATED', // 401, missing or expired token
  'FORBIDDEN', // 403, wrong role or not the owner
  'NOT_FOUND', // 404
  'CONFLICT', // 409, the change clashes with the current data
  'POST_CLOSED', // 409, a Returned / Found post can't be changed back
  'RATE_LIMITED', // 429
  'SERVER_ERROR', // 500
  'NOT_IMPLEMENTED', // 501, http client areas not built yet
  'NETWORK', // 0, no connection (client side only)
  // Asgardeo refusing a sign-in (client side only, status 0; our API never sends these):
  'INVALID_CODE', // wrong or expired emailed code
  'ACCOUNT_LOCKED', // too many wrong codes, or locked by an administrator
] as const;

export type Faculty = (typeof FACULTIES)[number];
export type FacultyOption = (typeof FACULTY_OPTIONS)[number];
export type Category = (typeof CATEGORIES)[number];
export type Role = (typeof ROLES)[number];
export type Gender = (typeof GENDERS)[number];
export type PostType = (typeof POST_TYPES)[number];
export type FoundStatus = (typeof FOUND_STATUSES)[number];
export type LostStatus = (typeof LOST_STATUSES)[number];
export type PostStatus = (typeof POST_STATUSES)[number];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export type ErrorCode = (typeof ERROR_CODES)[number];

/** Which statuses are valid for each post type. Used by forms, the mock and the API. */
export const STATUSES_BY_TYPE: Record<PostType, readonly PostStatus[]> = {
  FOUND: FOUND_STATUSES,
  LOST: LOST_STATUSES,
};

/** The "closed" status of each post type: Returned for found posts, Found for lost posts. */
export const CLOSED_STATUS: Record<PostType, PostStatus> = {
  FOUND: 'RETURNED',
  LOST: 'FOUND',
};
