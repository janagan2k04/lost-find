import { httpClient } from './http';
import type { ApiArea, ApiClient } from './types';

/**
 * Picks the mock or the http implementation for each API area.
 *
 *   EXPO_PUBLIC_API_MODE=mock|http          default for every area
 *   EXPO_PUBLIC_API_MODE_POSTS=http         per-area override, used during B1–B3
 *
 * Each variable is written out in full: Expo only inlines EXPO_PUBLIC_* names it can see literally.
 */
const globalMode = process.env.EXPO_PUBLIC_API_MODE ?? 'mock';

const overrides: Partial<Record<ApiArea, string | undefined>> = {
  auth: process.env.EXPO_PUBLIC_API_MODE_AUTH,
  me: process.env.EXPO_PUBLIC_API_MODE_ME,
  faculties: process.env.EXPO_PUBLIC_API_MODE_FACULTIES,
  posts: process.env.EXPO_PUBLIC_API_MODE_POSTS,
  uploads: process.env.EXPO_PUBLIC_API_MODE_UPLOADS,
  notifications: process.env.EXPO_PUBLIC_API_MODE_NOTIFICATIONS,
  admin: process.env.EXPO_PUBLIC_API_MODE_ADMIN,
};

const modeFor = (area: ApiArea) => overrides[area] ?? globalMode;

// Release builds set EXPO_PUBLIC_API_MODE=http and are not __DEV__, so the mock is never used there.
const mock: ApiClient | null =
  globalMode === 'mock' || __DEV__
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('./mock') as typeof import('./mock')).mockClient
    : null;

/** The client every screen uses: `api.posts.list(...)`, `api.auth.signIn()`, … */
export const api = new Proxy({} as ApiClient, {
  get: (_target, area: ApiArea) => (modeFor(area) === 'mock' && mock ? mock : httpClient)[area],
});

export { ApiError } from './types';
export type {
  AdminApi,
  ApiArea,
  ApiClient,
  AuthApi,
  FacultiesApi,
  MeApi,
  NotificationsApi,
  Page,
  PostsApi,
  RecoveryAnswer,
  RecoveryField,
  RecoveryStep,
  UploadsApi,
} from './types';
