import { LIMITS, type Page } from '@lostfind/shared';
import { HttpError } from './errors';

/**
 * Lists are paged by offset: the cursor is the index of the next item, as a string, so the
 * app treats it as opaque. Admin and notification lists are short, so offsets are cheap here.
 * One extra row is fetched to know whether another page exists.
 */
export function pageArgs(cursor?: string): { skip: number; take: number } {
  const skip = cursor === undefined ? 0 : Number(cursor);
  if (!Number.isInteger(skip) || skip < 0) {
    throw new HttpError(400, 'VALIDATION', 'Please check the highlighted fields.', {
      cursor: 'Invalid cursor',
    });
  }
  return { skip, take: LIMITS.pageSize + 1 };
}

/** Turns the rows fetched with pageArgs into a page. */
export function toPage<T>(rows: T[], skip: number): Page<T> {
  const hasMore = rows.length > LIMITS.pageSize;
  return {
    items: rows.slice(0, LIMITS.pageSize),
    nextCursor: hasMore ? String(skip + LIMITS.pageSize) : null,
  };
}
