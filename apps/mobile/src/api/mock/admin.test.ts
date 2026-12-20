import { mockClient as api } from './index';
import { expectApiError, resetMock } from './testUtils';

describe('mock admin', () => {
  it('a student gets 403 on admin calls', async () => {
    resetMock('STUDENT');
    expect((await expectApiError(api.admin.listUsers({}))).status).toBe(403);
  });

  it('the only admin is 2024cs086@stu.ucsc.cmb.ac.lk', async () => {
    resetMock('ADMIN');
    expect(await api.me.get()).toMatchObject({
      email: '2024cs086@stu.ucsc.cmb.ac.lk',
      role: 'ADMIN',
    });
    const { items } = await api.admin.listUsers({});
    expect(items.filter((u) => u.role === 'ADMIN')).toHaveLength(1);
  });

  it('searches and filters users', async () => {
    resetMock('ADMIN');
    const found = await api.admin.listUsers({ q: 'kasun' });
    expect(found.items.map((u) => u.id)).toEqual(['u-kasun']);
    const science = await api.admin.listUsers({ faculty: ['Science'] });
    expect(science.items.length).toBeGreaterThan(0);
    for (const u of science.items) expect(u.faculty).toBe('Science');
  });

  it('the admin can also do everything a student can', async () => {
    resetMock('ADMIN');
    const mine = await api.posts.list({ type: 'LOST', mine: true });
    expect(mine.items.length).toBeGreaterThan(0);
    const post = await api.posts.create({
      type: 'LOST',
      title: 'Blue Umbrella',
      category: 'Other',
      categoryOther: 'Umbrella',
      locationText: 'UCSC lobby',
      itemDate: new Date().toISOString().slice(0, 10),
      description: 'Blue folding umbrella left in the lobby.',
      contactNumber: '0771234567',
      photoUrls: [],
    });
    expect(post.isOwner).toBe(true);
    expect((await api.posts.revealContact('p-nimal-wallet')).contactNumber).toBeTruthy();
  });
});
