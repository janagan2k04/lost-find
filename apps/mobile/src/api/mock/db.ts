import {
  fixtureNotifications,
  fixturePosts,
  fixtureUsers,
  type MockNotification,
  type MockPost,
  type MockUser,
} from './fixtures';

/**
 * In-memory "database" for the mock API, seeded from the fixtures.
 * Writes (create post, edit profile, …) change it until the app reloads or `resetDb()` runs.
 */
export type MockDb = {
  users: MockUser[];
  posts: MockPost[];
  notifications: MockNotification[];
  /** Log of contact reveals, like the server's `contact_reveals` table. */
  reveals: { postId: string; viewerId: string; createdAt: string }[];
};

const seed = (): MockDb => ({
  users: fixtureUsers.map((u) => ({ ...u })),
  posts: fixturePosts.map((p) => ({ ...p, photoUrls: [...p.photoUrls] })),
  notifications: fixtureNotifications.map((n) => ({ ...n })),
  reveals: [],
});

export let db: MockDb = seed();

/** Restores the fixtures. Used by tests and the gallery's "Reset data" button. */
export function resetDb(): void {
  db = seed();
}
