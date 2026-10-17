import {
  CATEGORIES,
  FACULTIES,
  STATUSES_BY_TYPE,
  type Category,
  type Faculty,
  type PostListQuery,
  type PostStatus,
  type PostType,
} from '@lostfind/shared';
import { facultyLabel, formatDate } from '@/utils/format';

/**
 * Filter state behind the chips on Home and My Posts.
 * Kept as plain functions so the rules can be unit-tested without rendering anything.
 */
export type PostFilters = {
  category: Category[];
  /** Found posts only; lost posts have no faculty. */
  faculty: Faculty[];
  status: PostStatus[];
  from?: string;
  to?: string;
};

export type FilterKey = 'category' | 'faculty' | 'date' | 'status';

export const emptyFilters: PostFilters = { category: [], faculty: [], status: [] };

/** Chips shown for each tab, in display order. */
export function chipsFor(type: PostType): FilterKey[] {
  return type === 'FOUND'
    ? ['category', 'faculty', 'date', 'status']
    : ['category', 'date', 'status'];
}

/** Labels on the chips. */
export const chipLabels: Record<FilterKey, string> = {
  category: 'Category',
  faculty: 'Faculty',
  date: 'Date',
  status: 'Status',
};

/** Options in each multi-select sheet. Status options depend on the post type. */
export const categoryOptions = CATEGORIES.map((c) => ({ value: c, label: c }));
export const facultyOptions = FACULTIES.map((f) => ({ value: f, label: facultyLabel(f) }));
const statusLabels: Record<PostStatus, string> = {
  ACTIVE: 'Active',
  RETURNED: 'Returned',
  FOUND: 'Found',
};
export function statusOptions(type: PostType) {
  return STATUSES_BY_TYPE[type].map((s) => ({ value: s, label: statusLabels[s] }));
}

/**
 * The number on a chip: how many values are picked, or 1 for a date range with either end set.
 * 0 means the chip shows its default look.
 */
export function activeCount(filters: PostFilters, key: FilterKey): number {
  if (key === 'date') return filters.from || filters.to ? 1 : 0;
  return filters[key].length;
}

/** True when any chip of this tab is active (shows "Clear filters"). Faculty is ignored on lost posts. */
export function hasActiveFilters(filters: PostFilters, type: PostType): boolean {
  return chipsFor(type).some((key) => activeCount(filters, key) > 0);
}

/** Describes the date range for screen readers and the empty state, e.g. "1 Sep 2026 – 30 Sep 2026". */
export function describeDateRange(from?: string, to?: string): string | null {
  if (from && to) return `${formatDate(from)} – ${formatDate(to)}`;
  if (from) return `From ${formatDate(from)}`;
  if (to) return `Until ${formatDate(to)}`;
  return null;
}

/**
 * Builds the `GET /posts` query for a tab. Empty filters are left out entirely, the faculty filter
 * is dropped for lost posts, and statuses that don't belong to the type are removed, so the
 * query always passes the shared schema.
 */
export function toListQuery(
  type: PostType,
  filters: PostFilters,
  mine = false,
): Omit<PostListQuery, 'cursor'> {
  const query: Omit<PostListQuery, 'cursor'> = { type };
  if (filters.category.length) query.category = [...filters.category];
  if (type === 'FOUND' && filters.faculty.length) query.faculty = [...filters.faculty];
  const statuses = filters.status.filter((s) => STATUSES_BY_TYPE[type].includes(s));
  if (statuses.length) query.status = statuses;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (mine) query.mine = true;
  return query;
}
