import type { FacultyOption } from '@lostfind/shared';
import type { PrismaClient } from './db';
import { invalidField } from './errors';
import type { Faculty } from './generated/prisma/client';

/**
 * Users and found posts store a faculty the same way: a faculty row, or a typed name when
 * "Other" was picked.
 */

/** The columns to save for a chosen faculty. */
export async function facultyColumns(
  prisma: PrismaClient,
  faculty: FacultyOption,
  facultyOther?: string | null,
): Promise<{ facultyId: number | null; facultyOther: string | null }> {
  if (faculty === 'Other') return { facultyId: null, facultyOther: facultyOther ?? null };
  const row = await prisma.faculty.findUnique({ where: { name: faculty } });
  if (!row) throw invalidField('faculty', 'Select the faculty');
  return { facultyId: row.id, facultyOther: null };
}

/** The saved faculty as the app shows it. Null when there is none. */
export const facultyName = (row: {
  faculty: Faculty | null;
  facultyOther: string | null;
}): FacultyOption | null =>
  (row.faculty?.name ?? (row.facultyOther ? 'Other' : null)) as FacultyOption | null;

/** Faculty names from a filter → a `where` on those columns ("Other" = a typed name). */
export function facultyWhere(names: FacultyOption[] | undefined) {
  if (!names?.length) return {};
  const named = names.filter((name) => name !== 'Other');
  return {
    OR: [
      { faculty: { name: { in: named } } },
      ...(named.length < names.length ? [{ facultyId: null, facultyOther: { not: null } }] : []),
    ],
  };
}
