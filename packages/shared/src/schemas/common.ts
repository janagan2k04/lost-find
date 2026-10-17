import { z } from 'zod';
import { ERROR_CODES } from '../enums';

/** Database ids are opaque strings (cuid / uuid). */
export const idSchema = z.string().min(1);

/** A calendar date, `YYYY-MM-DD` (found date, lost date, filter range). */
export const dateSchema = z.iso.date();

/** A timestamp, ISO 8601 with time zone (created at, read at). */
export const dateTimeSchema = z.iso.datetime({ offset: true });

/** Cursor-paginated list response. Every list endpoint returns this shape. */
export const page = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });

export type Page<T> = { items: T[]; nextCursor: string | null };

/** Error body returned by the API for every non-2xx response. */
export const apiErrorSchema = z.object({
  code: z.enum(ERROR_CODES),
  message: z.string(),
  fieldErrors: z.record(z.string(), z.string()).optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
