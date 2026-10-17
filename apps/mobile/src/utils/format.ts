/**
 * Display formatting shared by components and screens.
 * Written by hand (not Intl) so the output is the same on every Android version.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2026-09-28` or an ISO timestamp → `28 Sep 2026` (the format used across the UI). */
export function formatDate(value: string): string {
  const [datePart = ''] = value.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return value;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** `Date` → `YYYY-MM-DD` in local time (what the date picker returns to the forms). */
export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD` → local `Date` at midnight. */
export function fromIsoDate(value: string): Date {
  const [y = 1970, m = 1, d = 1] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** ISO timestamp → "2 hours ago", "1 day ago", or a date for anything older than a week. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return formatDate(iso);
}

/** "Rajkumar Janagan" → "RJ" (avatar fallback when there is no photo). */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

/**
 * Faculty name as the post screens show it: "Arts" → "Arts Faculty", "UCSC" stays "UCSC".
 * For "Other" the typed name is shown instead.
 */
export function facultyLabel(faculty: string, facultyOther?: string | null): string {
  if (faculty === 'Other') return facultyOther || 'Other';
  return faculty === 'UCSC' ? faculty : `${faculty} Faculty`;
}

/** Category as shown on the details screen: "Other" → the typed category. */
export function categoryLabel(category: string, categoryOther?: string | null): string {
  return category === 'Other' ? categoryOther || 'Other' : category;
}
