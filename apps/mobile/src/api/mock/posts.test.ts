import { LIMITS, type CreatePostInput } from '@lostfind/shared';
import { mockControls } from './controls';
import { mockClient as api } from './index';
import { expectApiError, resetMock } from './testUtils';

const validFound: CreatePostInput = {
  type: 'FOUND',
  title: 'Blue Umbrella',
  category: 'Other',
  categoryOther: 'Umbrella',
  faculty: 'UCSC',
  locationText: 'UCSC entrance',
  itemDate: '2026-09-28',
  description: 'Blue umbrella with a wooden handle.',
  photoUrls: ['file:///photo.jpg'],
  contactNumber: '071 234 5678',
};

describe('mock posts', () => {
  beforeEach(() => resetMock('STUDENT'));

  it('never includes contactNumber in list or detail responses', async () => {
    const page = await api.posts.list({ type: 'FOUND' });
    for (const item of page.items) expect(item).not.toHaveProperty('contactNumber');
    const detail = await api.posts.get(page.items[0]!.id);
    expect(detail).not.toHaveProperty('contactNumber');
  });

  it('returns the contact number only from revealContact', async () => {
    const result = await api.posts.revealContact('p-nimal-wallet');
    expect(result.contactNumber).toBe('071 234 5678');
  });

  it('limits reveals per hour, except on your own posts', async () => {
    const theirs = (await api.posts.list({ type: 'FOUND' })).items.find((p) => !p.isOwner)!;
    for (let i = 0; i < LIMITS.revealsPerHour; i++) await api.posts.revealContact(theirs.id);
    const error = await expectApiError(api.posts.revealContact(theirs.id));
    expect(error.code).toBe('RATE_LIMITED');
    await expect(api.posts.revealContact('p-nimal-wallet')).resolves.toBeDefined();
  });

  it('paginates with nextCursor and then null', async () => {
    const first = await api.posts.list({ type: 'FOUND' });
    expect(first.items).toHaveLength(10);
    expect(first.nextCursor).not.toBeNull();

    let cursor = first.nextCursor;
    let total = first.items.length;
    while (cursor) {
      const next = await api.posts.list({ type: 'FOUND', cursor });
      total += next.items.length;
      cursor = next.nextCursor;
    }
    expect(total).toBe(25);
  });

  it('filters by category, faculty and status together', async () => {
    const page = await api.posts.list({
      type: 'FOUND',
      category: ['Wallet'],
      faculty: ['Arts'],
      status: ['ACTIVE'],
    });
    expect(page.items.length).toBeGreaterThan(0);
    for (const p of page.items) {
      expect(p.category).toBe('Wallet');
      expect(p.faculty).toBe('Arts');
      expect(p.status).toBe('ACTIVE');
    }
  });

  it("throws 403 when editing someone else's post", async () => {
    const theirs = (await api.posts.list({ type: 'FOUND' })).items.find((p) => !p.isOwner)!;
    const error = await expectApiError(api.posts.update(theirs.id, validFound));
    expect(error.status).toBe(403);
    expect(error.code).toBe('FORBIDDEN');
  });

  it('throws 400 for a status that does not belong to the post type', async () => {
    const error = await expectApiError(api.posts.setStatus('p-nimal-wallet', 'FOUND'));
    expect(error.status).toBe(400);
  });

  it('marks a found post Returned and refuses to reopen it', async () => {
    const updated = await api.posts.setStatus('p-nimal-wallet', 'RETURNED');
    expect(updated.status).toBe('RETURNED');
    const error = await expectApiError(api.posts.setStatus('p-nimal-wallet', 'ACTIVE'));
    expect(error.code).toBe('POST_CLOSED');
  });

  it('validates new posts with the shared schema', async () => {
    const error = await expectApiError(
      api.posts.create({ ...validFound, photoUrls: [], contactNumber: '123' }),
    );
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toHaveProperty('photoUrls');
    expect(error.fieldErrors).toHaveProperty('contactNumber');
  });

  it('creates a post owned by the signed-in user, starting Active', async () => {
    const post = await api.posts.create(validFound);
    expect(post.isOwner).toBe(true);
    expect(post.status).toBe('ACTIVE');
    const mine = await api.posts.list({ type: 'FOUND', mine: true });
    expect(mine.items.some((p) => p.id === post.id)).toBe(true);
  });

  it('returns empty lists when forceEmpty is on', async () => {
    mockControls.set({ forceEmpty: true });
    const page = await api.posts.list({ type: 'FOUND' });
    expect(page).toEqual({ items: [], nextCursor: null });
  });

  it('fails with NETWORK when offline and SERVER_ERROR when forced', async () => {
    mockControls.set({ offline: true });
    expect((await expectApiError(api.posts.list({ type: 'FOUND' }))).code).toBe('NETWORK');
    mockControls.set({ offline: false, forceError: true });
    expect((await expectApiError(api.posts.list({ type: 'FOUND' }))).code).toBe('SERVER_ERROR');
  });
});
