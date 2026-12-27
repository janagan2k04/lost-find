import type {
  AdminUser,
  CreatePostInput,
  ErrorCode,
  Me,
  Notification,
  Page,
  PostDetail,
  PostListQuery,
  PostStatus,
  PostSummary,
  RevealContactResponse,
  SignInCodeInput,
  StartSignInInput,
  UpdateMeInput,
  UpdatePostInput,
  UserListQuery,
} from '@lostfind/shared';

/**
 * The API client contract. Screens call `api.<area>.<method>()` (usually through
 * TanStack Query hooks) and never `fetch` directly. Two implementations exist:
 * `mock/` (in-memory, used until the backend phases) and `http/` (the real API).
 */

export type { Page };

/** Error thrown by every client method. `code` is one of the shared ERROR_CODES. */
export class ApiError extends Error {
  constructor(
    /** HTTP status; 0 for client-side errors (offline, cancelled). */
    public status: number,
    public code: ErrorCode,
    message: string,
    /** Per-field messages for 400 VALIDATION errors, keyed by field path. */
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * A sign-in waiting for its emailed code. The Login screen keeps it between its two steps and
 * hands it back unchanged; asking for a new code gives a new one.
 */
export type SignInChallenge = {
  /** The address the code was sent to. */
  email: string;
  flowId: string;
  authenticatorId: string;
  authnUrl: string;
  codeVerifier: string;
};

/**
 * Sign-in with a university email address and an emailed code. The first sign-in creates the
 * account. In mock mode the fixture user from the dev controls is signed in.
 */
export interface AuthApi {
  /** Emails a code to the address. Call again to send a new one. */
  startSignIn(input: StartSignInInput): Promise<SignInChallenge>;
  /** Throws ApiError(0, …) with INVALID_CODE or ACCOUNT_LOCKED when Asgardeo refuses the code. */
  confirmSignIn(challenge: SignInChallenge, input: SignInCodeInput): Promise<void>;
  signOut(): Promise<void>;
  /** Used by the http client for the Authorization header; null when signed out. */
  getAccessToken(): Promise<string | null>;
}

export interface MeApi {
  get(): Promise<Me>;
  update(input: UpdateMeInput): Promise<Me>;
}

export interface FacultiesApi {
  list(): Promise<string[]>;
}

export interface PostsApi {
  list(query: PostListQuery): Promise<Page<PostSummary>>;
  /** Never includes the contact number. */
  get(id: string): Promise<PostDetail>;
  /** The only way to get a contact number. */
  revealContact(id: string): Promise<RevealContactResponse>;
  create(input: CreatePostInput): Promise<PostDetail>;
  update(id: string, input: UpdatePostInput): Promise<PostDetail>;
  setStatus(id: string, status: PostStatus): Promise<PostDetail>;
  remove(id: string): Promise<void>;
}

export interface UploadsApi {
  /** Uploads a resized photo and returns its URL. Mock: returns the local uri. */
  uploadPhoto(localUri: string): Promise<{ url: string }>;
}

export interface NotificationsApi {
  list(cursor?: string): Promise<Page<Notification>>;
  markRead(ids: string[]): Promise<void>;
}

export interface AdminApi {
  listUsers(query: UserListQuery): Promise<Page<AdminUser>>;
}

export interface ApiClient {
  auth: AuthApi;
  me: MeApi;
  faculties: FacultiesApi;
  posts: PostsApi;
  uploads: UploadsApi;
  notifications: NotificationsApi;
  admin: AdminApi;
}

export type ApiArea = keyof ApiClient;
