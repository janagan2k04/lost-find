import type {
  AdminUser,
  CreatePostInput,
  ErrorCode,
  Me,
  Notification,
  Page,
  PendingRegistrationPage,
  PostDetail,
  PostListQuery,
  PostStatus,
  PostSummary,
  RegisterInput,
  RegistrationListQuery,
  RevealContactResponse,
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
 * Sign-in goes through Asgardeo. In mock mode signIn() just picks the
 * fixture user from the dev controls; in http mode it opens the Asgardeo login page.
 */
export interface AuthApi {
  /** Our API creates the account; Asgardeo sends the verification email. */
  register(input: RegisterInput): Promise<void>;
  /** Always resolves, so it can't be used to find out which emails are registered. */
  resendVerification(email: string): Promise<void>;
  /** Throws ApiError(0, 'CANCELLED') if the user closes the Asgardeo page. */
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  /** Used by the http client for the Authorization header; null when signed out. */
  getAccessToken(): Promise<string | null>;
  /** Change Password → Asgardeo My Account page (mock: does nothing). */
  openAccountPage(): Promise<void>;
}

export interface MeApi {
  /** Throws ApiError(403, an ACCOUNT_BLOCK_CODES code) unless the account is APPROVED. */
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
  /** One page of pending registrations, plus the total that match (for the count pill). */
  listRegistrations(query: RegistrationListQuery): Promise<PendingRegistrationPage>;
  approve(id: string): Promise<void>;
  reject(id: string): Promise<void>;
  listUsers(query: UserListQuery): Promise<Page<AdminUser>>;
  promote(id: string): Promise<void>;
  revoke(id: string): Promise<void>;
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
