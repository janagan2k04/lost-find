import { postListQuerySchema } from '@lostfind/shared';
import {
  activeCount,
  chipsFor,
  describeDateRange,
  emptyFilters,
  hasActiveFilters,
  statusOptions,
  toListQuery,
  type PostFilters,
} from './filters';

/** Filter chips on Home and My Posts. */
describe('post filters', () => {
  const all: PostFilters = {
    category: ['Wallet', 'Keys'],
    faculty: ['Arts', 'UCSC'],
    status: ['ACTIVE'],
    from: '2026-09-01',
    to: '2026-09-30',
  };

  it('shows the Faculty chip on found posts only, in the designed order', () => {
    expect(chipsFor('FOUND')).toEqual(['category', 'faculty', 'date', 'status']);
    expect(chipsFor('LOST')).toEqual(['category', 'date', 'status']);
  });

  it('offers the statuses of each post type', () => {
    expect(statusOptions('FOUND').map((o) => o.label)).toEqual(['Active', 'Returned']);
    expect(statusOptions('LOST').map((o) => o.label)).toEqual(['Active', 'Found']);
  });

  it('sends no filters when none are set', () => {
    expect(toListQuery('FOUND', emptyFilters)).toEqual({ type: 'FOUND' });
    expect(toListQuery('LOST', emptyFilters, true)).toEqual({ type: 'LOST', mine: true });
  });

  it('combines every filter for found posts', () => {
    expect(toListQuery('FOUND', all)).toEqual({
      type: 'FOUND',
      category: ['Wallet', 'Keys'],
      faculty: ['Arts', 'UCSC'],
      status: ['ACTIVE'],
      from: '2026-09-01',
      to: '2026-09-30',
    });
  });

  it('drops the faculty filter for lost posts', () => {
    expect(toListQuery('LOST', all).faculty).toBeUndefined();
  });

  it('drops statuses that do not belong to the post type', () => {
    const filters: PostFilters = { ...emptyFilters, status: ['RETURNED', 'FOUND'] };
    expect(toListQuery('FOUND', filters).status).toEqual(['RETURNED']);
    expect(toListQuery('LOST', filters).status).toEqual(['FOUND']);
  });

  it('always builds a query the API schema accepts', () => {
    for (const type of ['FOUND', 'LOST'] as const) {
      expect(postListQuerySchema.safeParse(toListQuery(type, all, true)).success).toBe(true);
    }
  });

  it('counts active values per chip, and the date range as one', () => {
    expect(activeCount(all, 'category')).toBe(2);
    expect(activeCount(all, 'faculty')).toBe(2);
    expect(activeCount(all, 'date')).toBe(1);
    expect(activeCount({ ...emptyFilters, to: '2026-09-30' }, 'date')).toBe(1);
    expect(activeCount(emptyFilters, 'date')).toBe(0);
  });

  it('ignores a faculty filter on lost posts when deciding if any filter is active', () => {
    const facultyOnly: PostFilters = { ...emptyFilters, faculty: ['Law'] };
    expect(hasActiveFilters(facultyOnly, 'FOUND')).toBe(true);
    expect(hasActiveFilters(facultyOnly, 'LOST')).toBe(false);
    expect(hasActiveFilters(emptyFilters, 'FOUND')).toBe(false);
  });

  it('describes open and closed date ranges', () => {
    expect(describeDateRange('2026-09-01', '2026-09-30')).toBe('1 Sep 2026 – 30 Sep 2026');
    expect(describeDateRange('2026-09-01')).toBe('From 1 Sep 2026');
    expect(describeDateRange(undefined, '2026-09-30')).toBe('Until 30 Sep 2026');
    expect(describeDateRange()).toBeNull();
  });
});
