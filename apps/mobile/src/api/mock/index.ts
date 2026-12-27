import {
  CLOSED_STATUS,
  FACULTIES,
  LIMITS,
  STATUSES_BY_TYPE,
  createPostSchema,
  postListQuerySchema,
  setPostStatusSchema,
  signInCodeSchema,
  startSignInSchema,
  updateMeSchema,
  updatePostSchema,
  userListQuerySchema,
  type AdminUser,
  type Me,
  type Notification,
  type PostDetail,
  type PostSummary,
} from '@lostfind/shared';
import { ApiError, type ApiClient } from '../types';
import { mockControls, type MockSignInRefusal } from './controls';
import { db } from './db';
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
 * - role checks on every admin call
 * - every write validated with the shared zod schemas
 */

// ---------- session helpers ----------

/** Runs the common start of every call: latency, then the offline / error switches. */
async function start(): Promise<void> {
  await delay();
  checkNetwork();
}

/** The signed-in fixture user. Throws 401 when signed out; required by every call but auth.*. */
function sessionUser(): MockUser {
  const { signedIn, role } = mockControls.get();
  if (!signedIn) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');
  const user = db.users.find((u) => u.id === SIGNED_IN_USER_BY_ROLE[role]);
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.');
  return user;
}

/** The code every mock sign-in accepts. */
export const MOCK_SIGN_IN_CODE = '123456';

/** The messages the http client shows for Asgardeo's refusals, so the mock reads the same. */
const SIGN_IN_REFUSALS: Record<MockSignInRefusal, string> = {
  INVALID_CODE: 'The code is incorrect or has expired. Check it or ask for a new one.',
  ACCOUNT_LOCKED: 'Your account is locked after too many wrong codes. Please try again later.',
};

function requireAdmin(user: MockUser): void {
  if (user.role !== 'ADMIN') throw forbidden('Admins only.');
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
    postedBy: { fullName: owner?.fullName ?? 'Unknown', faculty: owner?.faculty ?? null },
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

/** Newest item date first, then newest post. */
const byNewest = (a: MockPost, b: MockPost) =>
  b.itemDate.localeCompare(a.itemDate) || b.createdAt.localeCompare(a.createdAt);

// ---------- the client ----------

export const mockClient: ApiClient = {
  auth: {
    async startSignIn(input) {
      await start();
      // Any university address works; the signed-in user is the one picked on the gallery
      // switcher, and no email is sent.
      const { email } = parseOrThrow(startSignInSchema, input);
      return { email, flowId: 'mock', authenticatorId: 'mock', authnUrl: '', codeVerifier: '' };
    },

    async confirmSignIn(_challenge, input) {
      await start();
      const { code } = parseOrThrow(signInCodeSchema, input);
      // The refusal control stands in for Asgardeo saying no.
      const refusal =
        mockControls.get().signInRefusal ?? (code === MOCK_SIGN_IN_CODE ? null : 'INVALID_CODE');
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
  },

  me: {
    async get() {
      await start();
      return toMe(sessionUser());
    },

    async update(input) {
      await start();
      const user = sessionUser();
      const data = parseOrThrow(updateMeSchema, input);
      Object.assign(user, data);
      // A typed faculty name only goes with "Other".
      if (user.faculty !== 'Other') user.facultyOther = null;
      return toMe(user);
    },
  },

  faculties: {
    async list() {
      await start();
      sessionUser();
      return [...FACULTIES];
    },
  },

  posts: {
    async list(query) {
      await start();
      const user = sessionUser();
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
      const user = sessionUser();
      return toDetail(findPost(id), user.id);
    },

    async revealContact(id) {
      await start();
      const user = sessionUser();
      const post = findPost(id);
      // Owners reading their own number (the edit form does) are not logged or limited.
      if (post.ownerId !== user.id) {
        const hourAgo = new Date(Date.now() - 60 * 60_000).toISOString();
        const recent = db.reveals.filter((r) => r.viewerId === user.id && r.createdAt > hourAgo);
        if (recent.length >= LIMITS.revealsPerHour) {
          throw new ApiError(
            429,
            'RATE_LIMITED',
            'You have revealed too many contact numbers. Please try again later.',
          );
        }
        db.reveals.push({ postId: post.id, viewerId: user.id, createdAt: nowIso() });
      }
      return { contactNumber: post.contactNumber };
    },

    async create(input) {
      await start();
      const user = sessionUser();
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
      const user = sessionUser();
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
      const user = sessionUser();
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
      const user = sessionUser();
      const post = findOwnPost(id, user);
      db.posts = db.posts.filter((p) => p.id !== post.id);
    },
  },

  uploads: {
    async uploadPhoto(localUri) {
      await start();
      sessionUser();
      // The real client uploads to Vercel Blob; the mock just keeps the local file.
      return { url: localUri };
    },
  },

  notifications: {
    async list(cursor) {
      await start();
      const user = sessionUser();
      const items = db.notifications
        .filter((n) => n.userId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(toNotification);
      return paginate(items, cursor);
    },

    async markRead(ids) {
      await start();
      const user = sessionUser();
      const now = nowIso();
      for (const n of db.notifications) {
        if (n.userId === user.id && ids.includes(n.id) && !n.readAt) n.readAt = now;
      }
    },
  },

  admin: {
    async listUsers(query) {
      await start();
      requireAdmin(sessionUser());
      const q = parseOrThrow(userListQuerySchema, query);
      const needle = q.q?.toLowerCase();
      const items = db.users
        .filter((u) => !q.faculty?.length || (u.faculty !== null && q.faculty.includes(u.faculty)))
        .filter(
          (u) =>
            !needle ||
            [u.fullName, u.email, u.registrationNo].some((v) => v?.toLowerCase().includes(needle)),
        )
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
        .map(toAdminUser);
      return paginate(items, q.cursor);
    },
  },
};

export {
  mockControls,
  useMockControls,
  type MockControls,
  type MockSignInRefusal,
} from './controls';
export { resetDb } from './db';
