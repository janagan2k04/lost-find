import {
  CLOSED_STATUS,
  changePasswordSchema,
  FACULTIES,
  STATUSES_BY_TYPE,
  createPostSchema,
  postListQuerySchema,
  registerSchema,
  registrationListQuerySchema,
  resendVerificationSchema,
  setPostStatusSchema,
  signInSchema,
  updateMeSchema,
  updatePostSchema,
  userListQuerySchema,
  type AdminUser,
  type Me,
  type Notification,
  type NotificationType,
  type PendingRegistration,
  type PostDetail,
  type PostSummary,
} from '@lostfind/shared';
import { ApiError, type ApiClient } from '../types';
import { mockControls, type MockSignInRefusal } from './controls';
import { db } from './db';
import { continueMockRecovery, startMockRecovery } from './passwordRecovery';
import { SIGNED_IN_USER_BY_ROLE, type MockPost, type MockUser } from './fixtures';
import {
  checkNetwork,
  delay,
  forbidden,
  newId,
  notFound,
  nowIso,
  paginate,
  parseOrThrow,
} from './util';

/**
 * Mock implementation of the API. It follows the server rules, so the
 * screens don't depend on behaviour the real API won't have:
 * - no contact number outside revealContact
 * - status values per post type, and closed posts can't be reopened
 * - ownership checks on every post write
 * - role checks on every admin call; faculty admins only see their own faculty
 * - every write validated with the shared zod schemas
 */

// ---------- session helpers ----------

/** Runs the common start of every call: latency, then the offline / error switches. */
async function start(): Promise<void> {
  await delay();
  checkNetwork();
}

/** The signed-in fixture user, whatever their account state. Throws 401 when signed out. */
function sessionUser(): MockUser {
  const { signedIn, role } = mockControls.get();
  if (!signedIn) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');
  const user = db.users.find((u) => u.id === SIGNED_IN_USER_BY_ROLE[role]);
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');
  // One account can be signed in under more than one role (Rajkumar is both the
  // faculty admin and the super admin), so the switcher's role wins.
  user.role = role;
  return user;
}

/** Throws the account-state code chosen on the dev switcher (anything but APPROVED). */
function assertAccountUsable(): void {
  const { accountState } = mockControls.get();
  if (accountState === 'PENDING_APPROVAL')
    throw new ApiError(403, 'PENDING_APPROVAL', 'Your registration is waiting for admin approval.');
  if (accountState === 'REJECTED')
    throw new ApiError(403, 'REJECTED', 'Your registration was rejected. You may register again.');
  if (accountState === 'NOT_REGISTERED')
    throw new ApiError(403, 'NOT_REGISTERED', 'No Lost Find account was found for this sign-in.');
}

/** Mock Change Password treats this as a wrong current password. */
export const MOCK_WRONG_PASSWORD = 'Wrong-pass1';

/** The messages the http client shows for Asgardeo's refusals, so the mock reads the same. */
const SIGN_IN_REFUSALS: Record<MockSignInRefusal, string> = {
  INVALID_CREDENTIALS: 'Incorrect email or password. 4 attempts left.',
  EMAIL_NOT_VERIFIED: 'Verify your email first: open the link we sent to your university email.',
  ACCOUNT_LOCKED:
    'Your account is locked after too many wrong passwords. Try again later or reset your password.',
};

/** Signed in and APPROVED: required by every call except auth.* and me.get. */
function approvedUser(): MockUser {
  const user = sessionUser();
  assertAccountUsable();
  return user;
}

function requireAdmin(user: MockUser): void {
  if (user.role === 'STUDENT') throw forbidden('Admins only.');
}

function requireSuperAdmin(user: MockUser): void {
  if (user.role !== 'SUPER_ADMIN') throw forbidden('Super admin only.');
}

// ---------- mappers (server row → API response) ----------

function toMe(u: MockUser): Me {
  return {
    id: u.id,
    fullName: u.fullName,
    gender: u.gender,
    email: u.email,
    faculty: u.faculty,
    facultyOther: u.facultyOther,
    degreeProgramme: u.degreeProgramme,
    registrationNo: u.registrationNo,
    photoUrl: u.photoUrl,
    role: u.role,
    status: u.status,
    pushEnabled: u.pushEnabled,
  };
}

/** List row. The contact number is deliberately left out. */
function toSummary(p: MockPost, viewerId: string): PostSummary {
  return {
    id: p.id,
    type: p.type,
    title: p.title,
    category: p.category,
    categoryOther: p.categoryOther,
    faculty: p.faculty,
    facultyOther: p.facultyOther,
    locationText: p.locationText,
    itemDate: p.itemDate,
    description: p.description,
    status: p.status,
    thumbnailUrl: p.photoUrls[0] ?? null,
    createdAt: p.createdAt,
    isOwner: p.ownerId === viewerId,
  };
}

/** Detail. Still no contact number. */
function toDetail(p: MockPost, viewerId: string): PostDetail {
  const owner = db.users.find((u) => u.id === p.ownerId);
  return {
    ...toSummary(p, viewerId),
    photoUrls: [...p.photoUrls],
    postedBy: { fullName: owner?.fullName ?? 'Unknown', faculty: owner?.faculty ?? '' },
  };
}

function toPending(u: MockUser): PendingRegistration {
  return {
    id: u.id,
    fullName: u.fullName,
    registrationNo: u.registrationNo,
    degreeProgramme: u.degreeProgramme,
    email: u.email,
    faculty: u.faculty,
    facultyOther: u.facultyOther,
    requestedAt: u.requestedAt,
  };
}

function toAdminUser(u: MockUser): AdminUser {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    faculty: u.faculty,
    registrationNo: u.registrationNo,
    role: u.role,
    photoUrl: u.photoUrl,
  };
}

function toNotification(n: (typeof db.notifications)[number]): Notification {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    readAt: n.readAt,
    createdAt: n.createdAt,
  };
}

// ---------- lookups ----------

function findPost(id: string): MockPost {
  const post = db.posts.find((p) => p.id === id);
  if (!post) throw notFound('Post');
  return post;
}

function findOwnPost(id: string, user: MockUser): MockPost {
  const post = findPost(id);
  if (post.ownerId !== user.id) throw forbidden('You can only change your own posts.');
  return post;
}

function findUser(id: string): MockUser {
  const user = db.users.find((u) => u.id === id);
  if (!user) throw notFound('User');
  return user;
}

/** A faculty admin may only act on their own faculty; the super admin on any. */
function assertFacultyScope(admin: MockUser, target: MockUser): void {
  if (admin.role === 'FACULTY_ADMIN' && target.faculty !== admin.faculty) {
    throw forbidden('You can only manage registrations from your own faculty.');
  }
}

function notify(userId: string, type: NotificationType, title: string, body: string): void {
  db.notifications.push({
    id: newId('n'),
    userId,
    type,
    title,
    body,
    readAt: null,
    createdAt: nowIso(),
  });
}

/** Newest item date first, then newest post. */
const byNewest = (a: MockPost, b: MockPost) =>
  b.itemDate.localeCompare(a.itemDate) || b.createdAt.localeCompare(a.createdAt);

// ---------- the client ----------

export const mockClient: ApiClient = {
  auth: {
    async register(input) {
      await start();
      const data = parseOrThrow(registerSchema, input);
      const existing = db.users.find((u) => u.email === data.email);
      if (existing && existing.status !== 'REJECTED') {
        throw new ApiError(409, 'CONFLICT', 'This email is already registered.', {
          email: 'This email is already registered.',
        });
      }
      const fields: MockUser = {
        id: existing?.id ?? newId('u'),
        fullName: data.fullName,
        gender: data.gender,
        email: data.email,
        faculty: data.faculty,
        facultyOther: data.facultyOther ?? null,
        degreeProgramme: data.degreeProgramme,
        registrationNo: data.registrationNo,
        photoUrl: null,
        role: 'STUDENT',
        status: 'PENDING_EMAIL', // Asgardeo sends the verification email
        pushEnabled: true,
        requestedAt: nowIso(),
      };
      // A rejected student registering again reuses their row.
      if (existing) Object.assign(existing, fields);
      else db.users.push(fields);
    },

    async resendVerification(email) {
      await start();
      parseOrThrow(resendVerificationSchema, { email });
      // Same response whether or not the email exists.
    },

    async signIn(input) {
      await start();
      // Any valid email and password work; the signed-in user is the one picked on the
      // gallery switcher. The refusal control stands in for Asgardeo saying no.
      parseOrThrow(signInSchema, input);
      const refusal = mockControls.get().signInRefusal;
      if (refusal) throw new ApiError(0, refusal, SIGN_IN_REFUSALS[refusal]);
      mockControls.set({ signedIn: true });
    },

    async signOut() {
      await delay();
      mockControls.set({ signedIn: false });
    },

    async getAccessToken() {
      return mockControls.get().signedIn ? 'mock-access-token' : null;
    },

    async startPasswordRecovery() {
      await start();
      return startMockRecovery();
    },

    async continuePasswordRecovery(answer) {
      await start();
      return continueMockRecovery(answer);
    },

    async changePassword(input) {
      await start();
      sessionUser();
      const data = parseOrThrow(changePasswordSchema, input);
      // The mock keeps no passwords; this one stands in for a wrong current password.
      if (data.currentPassword === MOCK_WRONG_PASSWORD) {
        throw new ApiError(400, 'VALIDATION', 'Please check the highlighted fields.', {
          currentPassword: 'Your current password is incorrect',
        });
      }
    },
  },

  me: {
    async get() {
      await start();
      const user = sessionUser();
      assertAccountUsable();
      return toMe(user);
    },

    async update(input) {
      await start();
      const user = approvedUser();
      const data = parseOrThrow(updateMeSchema, input);
      Object.assign(user, data);
      return toMe(user);
    },
  },

  faculties: {
    async list() {
      await start();
      approvedUser();
      return [...FACULTIES];
    },
  },

  posts: {
    async list(query) {
      await start();
      const user = approvedUser();
      const q = parseOrThrow(postListQuerySchema, query);
      const items = db.posts
        .filter((p) => p.type === q.type)
        .filter((p) => !q.status?.length || q.status.includes(p.status))
        .filter((p) => !q.category?.length || q.category.includes(p.category))
        .filter(
          (p) =>
            q.type !== 'FOUND' ||
            !q.faculty?.length ||
            (p.faculty !== null && q.faculty.includes(p.faculty)),
        )
        .filter((p) => !q.from || p.itemDate >= q.from)
        .filter((p) => !q.to || p.itemDate <= q.to)
        .filter((p) => !q.mine || p.ownerId === user.id)
        .sort(byNewest)
        .map((p) => toSummary(p, user.id));
      return paginate(items, q.cursor);
    },

    async get(id) {
      await start();
      const user = approvedUser();
      return toDetail(findPost(id), user.id);
    },

    async revealContact(id) {
      await start();
      const user = approvedUser();
      const post = findPost(id);
      db.reveals.push({ postId: post.id, viewerId: user.id, createdAt: nowIso() });
      return { contactNumber: post.contactNumber };
    },

    async create(input) {
      await start();
      const user = approvedUser();
      const data = parseOrThrow(createPostSchema, input);
      const post: MockPost = {
        id: newId('p'),
        type: data.type,
        ownerId: user.id,
        title: data.title,
        category: data.category,
        categoryOther: data.categoryOther ?? null,
        faculty: data.type === 'FOUND' ? data.faculty : null,
        facultyOther: data.type === 'FOUND' ? (data.facultyOther ?? null) : null,
        locationText: data.locationText,
        itemDate: data.itemDate,
        description: data.description,
        contactNumber: data.contactNumber,
        status: 'ACTIVE',
        photoUrls: data.photoUrls,
        createdAt: nowIso(),
      };
      db.posts.push(post);
      return toDetail(post, user.id);
    },

    async update(id, input) {
      await start();
      const user = approvedUser();
      const post = findOwnPost(id, user);
      const data = parseOrThrow(updatePostSchema, input);
      if (data.type !== post.type) {
        throw new ApiError(400, 'VALIDATION', 'A post cannot change between found and lost.', {
          type: 'Cannot change the post type.',
        });
      }
      Object.assign(post, {
        title: data.title,
        category: data.category,
        categoryOther: data.categoryOther ?? null,
        faculty: data.type === 'FOUND' ? data.faculty : null,
        facultyOther: data.type === 'FOUND' ? (data.facultyOther ?? null) : null,
        locationText: data.locationText,
        itemDate: data.itemDate,
        description: data.description,
        contactNumber: data.contactNumber,
        photoUrls: data.photoUrls,
      });
      return toDetail(post, user.id);
    },

    async setStatus(id, status) {
      await start();
      const user = approvedUser();
      const post = findOwnPost(id, user);
      parseOrThrow(setPostStatusSchema, { status });
      if (!STATUSES_BY_TYPE[post.type].includes(status)) {
        throw new ApiError(400, 'VALIDATION', `${status} is not a valid status for this post.`, {
          status: 'Invalid status for this post type.',
        });
      }
      // A Returned / Found post can't be made Active again.
      if (post.status === CLOSED_STATUS[post.type] && status !== post.status) {
        throw new ApiError(409, 'POST_CLOSED', 'This post is closed and cannot be reopened.');
      }
      post.status = status;
      return toDetail(post, user.id);
    },

    async remove(id) {
      await start();
      const user = approvedUser();
      const post = findOwnPost(id, user);
      db.posts = db.posts.filter((p) => p.id !== post.id);
    },
  },

  uploads: {
    async uploadPhoto(localUri) {
      await start();
      approvedUser();
      // The real client uploads to Vercel Blob; the mock just keeps the local file.
      return { url: localUri };
    },
  },

  notifications: {
    async list(cursor) {
      await start();
      const user = approvedUser();
      const items = db.notifications
        .filter((n) => n.userId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(toNotification);
      return paginate(items, cursor);
    },

    async markRead(ids) {
      await start();
      const user = approvedUser();
      const now = nowIso();
      for (const n of db.notifications) {
        if (n.userId === user.id && ids.includes(n.id) && !n.readAt) n.readAt = now;
      }
    },
  },

  admin: {
    async listRegistrations(query) {
      await start();
      const admin = approvedUser();
      requireAdmin(admin);
      const q = parseOrThrow(registrationListQuerySchema, query);
      const items = db.users
        .filter((u) => u.status === 'PENDING_APPROVAL')
        // Faculty admins always get their own faculty; the filters are for the super admin.
        .filter((u) =>
          admin.role === 'FACULTY_ADMIN'
            ? u.faculty === admin.faculty
            : !q.faculty?.length || q.faculty.includes(u.faculty),
        )
        .filter((u) => !q.from || u.requestedAt.slice(0, 10) >= q.from)
        .filter((u) => !q.to || u.requestedAt.slice(0, 10) <= q.to)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map(toPending);
      const pageResult = paginate(items, q.cursor);
      // forceEmpty empties the page, so the total follows it.
      return { ...pageResult, total: mockControls.get().forceEmpty ? 0 : items.length };
    },

    async approve(id) {
      await start();
      const admin = approvedUser();
      requireAdmin(admin);
      const target = findUser(id);
      assertFacultyScope(admin, target);
      if (target.status !== 'PENDING_APPROVAL') {
        throw new ApiError(409, 'CONFLICT', 'This registration is not pending.');
      }
      target.status = 'APPROVED';
      notify(
        target.id,
        'ACCOUNT_APPROVED',
        'Account Approved',
        'Your account has been approved by your faculty admin. You can now use the Lost Find system.',
      );
    },

    async reject(id) {
      await start();
      const admin = approvedUser();
      requireAdmin(admin);
      const target = findUser(id);
      assertFacultyScope(admin, target);
      if (target.status !== 'PENDING_APPROVAL') {
        throw new ApiError(409, 'CONFLICT', 'This registration is not pending.');
      }
      // The server also deletes the Asgardeo user here, so the student can register again.
      target.status = 'REJECTED';
    },

    async listUsers(query) {
      await start();
      const admin = approvedUser();
      requireSuperAdmin(admin);
      const q = parseOrThrow(userListQuerySchema, query);
      const needle = q.q?.toLowerCase();
      const items = db.users
        // The super admin is also the faculty admin of their own faculty, so they are listed
        // on the Faculty Admins tab too (shown with a Super Admin badge, never revocable).
        .filter(
          (u) =>
            u.status === 'APPROVED' &&
            (u.role === q.role || (q.role === 'FACULTY_ADMIN' && u.role === 'SUPER_ADMIN')),
        )
        .filter((u) => !q.faculty?.length || q.faculty.includes(u.faculty))
        .filter(
          (u) =>
            !needle ||
            [u.fullName, u.email, u.registrationNo].some((v) => v.toLowerCase().includes(needle)),
        )
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
        .map(toAdminUser);
      return paginate(items, q.cursor);
    },

    async promote(id) {
      await start();
      const admin = approvedUser();
      requireSuperAdmin(admin);
      const target = findUser(id);
      if (target.role !== 'STUDENT' || target.status !== 'APPROVED') {
        throw new ApiError(409, 'CONFLICT', 'Only approved students can be promoted.');
      }
      target.role = 'FACULTY_ADMIN';
      notify(
        target.id,
        'ROLE_PROMOTED',
        'You are now a Faculty Admin',
        `You can approve student registrations for ${target.faculty}.`,
      );
    },

    async revoke(id) {
      await start();
      const admin = approvedUser();
      requireSuperAdmin(admin);
      const target = findUser(id);
      if (target.role !== 'FACULTY_ADMIN') {
        throw new ApiError(409, 'CONFLICT', 'This user is not a faculty admin.');
      }
      target.role = 'STUDENT';
      notify(
        target.id,
        'ROLE_REVOKED',
        'Admin rights removed',
        'You are now a student account again.',
      );
    },
  },
};

export {
  mockControls,
  useMockControls,
  type MockAccountState,
  type MockControls,
  type MockSignInRefusal,
} from './controls';
export { resetDb } from './db';
