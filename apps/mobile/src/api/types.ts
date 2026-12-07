import type {
  AdminUser,
  ChangePasswordInput,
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
  SignInInput,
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
 * Sign-in goes to Asgardeo from our own Login screen. In mock mode signIn() signs in the
 * fixture user from the dev controls; in http mode it sends the credentials to Asgardeo.
 */
export interface AuthApi {
  /** Our API creates the account; Asgardeo sends the verification email. */
  register(input: RegisterInput): Promise<void>;
  /** Always resolves, so it can't be used to find out which emails are registered. */
  resendVerification(email: string): Promise<void>;
  /**
   * Throws ApiError(0, …) with INVALID_CREDENTIALS, EMAIL_NOT_VERIFIED or ACCOUNT_LOCKED when
   * Asgardeo refuses the sign-in. The password is sent to Asgardeo only, never to our API.
   */
  signIn(input: SignInInput): Promise<void>;
  signOut(): Promise<void>;
  /** Used by the http client for the Authorization header; null when signed out. */
  getAccessToken(): Promise<string | null>;
  /**
   * Changes the signed-in user's password at Asgardeo. A wrong current password or a password
   * the policy refuses comes back as 400 VALIDATION with a field error.
   */
  changePassword(input: ChangePasswordInput): Promise<void>;
  /** Starts Forgot Password; Asgardeo decides the steps (email, emailed code, new password). */
  startPasswordRecovery(): Promise<RecoveryStep>;
  /** Sends one step's answers and returns the next step, or the same step with an error. */
  continuePasswordRecovery(answer: RecoveryAnswer): Promise<RecoveryStep>;
}

/** One field Asgardeo asks for during password recovery. */
export type RecoveryField = {
  /** The key Asgardeo expects the value under. */
  id: string;
  label: string;
  kind: 'email' | 'code' | 'password' | 'text';
  required: boolean;
};

/**
 * A step of Asgardeo's password recovery flow, simplified from its screen description so the
 * app can show it with our own components.
 */
export type RecoveryStep =
  | {
      status: 'step';
      flowId: string;
      title: string | null;
      /** Explanations to show above the fields, in order. */
      messages: string[];
      fields: RecoveryField[];
      /**
       * Buttons; the first is the main one. Empty on the final "check your email" step.
       * A resend button sends the step without answers, which asks Asgardeo to email again.
       */
      actions: { id: string; label: string; resend: boolean }[];
      /** Why the last answer was refused, e.g. a wrong code. */
      error: string | null;
    }
  | { status: 'complete' };

export type RecoveryAnswer = {
  flowId: string;
  actionId: string;
  inputs: Record<string, string>;
};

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
