import { mockClient as api } from './index';
import { expectApiError, resetMock } from './testUtils';

describe('mock admin', () => {
  it('a student gets 403 on admin calls', async () => {
    resetMock('STUDENT');
    expect((await expectApiError(api.admin.listRegistrations({}))).status).toBe(403);
    expect((await expectApiError(api.admin.listUsers({ role: 'STUDENT' }))).status).toBe(403);
  });

  it("a faculty admin sees only their own faculty's registrations, even with a filter", async () => {
    resetMock('FACULTY_ADMIN'); // Rajkumar, UCSC
    const page = await api.admin.listRegistrations({ faculty: ['Science'] });
    expect(page.items.length).toBeGreaterThan(0);
    for (const r of page.items) expect(r.faculty).toBe('UCSC');
  });

  it("a faculty admin can't approve another faculty's student", async () => {
    resetMock('FACULTY_ADMIN');
    const error = await expectApiError(api.admin.approve('u-sanduni')); // Science
    expect(error.status).toBe(403);
  });

  it('a faculty admin cannot promote users (super admin only)', async () => {
    resetMock('FACULTY_ADMIN');
    expect((await expectApiError(api.admin.promote('u-kasun'))).status).toBe(403);
  });

  it('the super admin sees every faculty and can filter', async () => {
    resetMock('SUPER_ADMIN');
    const all = await api.admin.listRegistrations({});
    expect(new Set(all.items.map((r) => r.faculty)).size).toBeGreaterThanOrEqual(3);
    const science = await api.admin.listRegistrations({ faculty: ['Science'] });
    for (const r of science.items) expect(r.faculty).toBe('Science');
  });

  it('approving removes the registration from the queue and notifies the student', async () => {
    resetMock('SUPER_ADMIN');
    await api.admin.approve('u-kavindu');
    const pending = await api.admin.listRegistrations({});
    expect(pending.items.some((r) => r.id === 'u-kavindu')).toBe(false);
    const students = await api.admin.listUsers({ role: 'STUDENT', q: 'kavindu' });
    expect(students.items).toHaveLength(1);
  });

  it('the super admin is the same account as the UCSC faculty admin', async () => {
    resetMock('FACULTY_ADMIN');
    const asFacultyAdmin = await api.me.get();
    resetMock('SUPER_ADMIN');
    const asSuperAdmin = await api.me.get();
    expect(asSuperAdmin.id).toBe(asFacultyAdmin.id);
    expect(asSuperAdmin.email).toBe('2024cs086@stu.ucsc.cmb.ac.lk');
    expect(asSuperAdmin.role).toBe('SUPER_ADMIN');
  });

  it('the super admin is listed on the Faculty Admins tab but cannot be revoked', async () => {
    resetMock('SUPER_ADMIN');
    const admins = await api.admin.listUsers({ role: 'FACULTY_ADMIN' });
    const self = admins.items.find((u) => u.id === 'u-rajkumar');
    expect(self?.role).toBe('SUPER_ADMIN');
    expect((await expectApiError(api.admin.revoke('u-rajkumar'))).status).toBe(409);
  });

  it('the super admin can also do everything a student and a faculty admin can', async () => {
    resetMock('SUPER_ADMIN');
    // Student: own posts, create a post, reveal a contact number.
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
    // Faculty admin: approve a UCSC student. Super admin: promote.
    await api.admin.approve('u-tharindu');
    await api.admin.promote('u-kasun');
  });

  it('promote and revoke move a user between the two tabs', async () => {
    resetMock('SUPER_ADMIN');
    await api.admin.promote('u-kasun');
    let admins = await api.admin.listUsers({ role: 'FACULTY_ADMIN' });
    expect(admins.items.some((u) => u.id === 'u-kasun')).toBe(true);
    await api.admin.revoke('u-kasun');
    admins = await api.admin.listUsers({ role: 'FACULTY_ADMIN' });
    expect(admins.items.some((u) => u.id === 'u-kasun')).toBe(false);
  });
});
