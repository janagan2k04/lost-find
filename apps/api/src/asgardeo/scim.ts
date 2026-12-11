/**
 * Asgardeo user management over SCIM2, used to create, read and delete Asgardeo users.
 * Routes and the seed depend on the `ScimClient` interface, so tests swap in an
 * in-memory fake and never call the real Asgardeo.
 */

export interface ScimUser {
  /** Asgardeo user id; the `sub` of that user's access tokens. */
  id: string;
  email: string;
  emailVerified: boolean;
}

export interface CreateScimUserInput {
  email: string;
  password: string;
  fullName: string;
}

export interface ScimClient {
  /** Creates the user with email verification on, so Asgardeo sends the verification email. */
  createUser(input: CreateScimUserInput): Promise<ScimUser>;
  /** Null if no such user. */
  getUser(id: string): Promise<ScimUser | null>;
  findUserByEmail(email: string): Promise<ScimUser | null>;
  /** Succeeds if the user is already gone. */
  deleteUser(id: string): Promise<void>;
  /** Asks Asgardeo to email a fresh verification link to a user who hasn't verified yet. */
  resendVerification(email: string): Promise<void>;
}

/** Asgardeo answered with an error. `status` is the HTTP status (409 = user already exists). */
export class ScimError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ScimError';
  }
}

const WSO2_SCHEMA = 'urn:scim:wso2:schema';
const USER_SCHEMA = 'urn:ietf:params:scim:schemas:core:2.0:User';

// Only what the API needs: create, read, list (search by email) and delete users, and
// create a new verification code (resend the verification email).
const SCOPES = [
  'internal_user_mgt_create',
  'internal_user_mgt_view',
  'internal_user_mgt_list',
  'internal_user_mgt_delete',
  'internal_user_code_mgt_create',
].join(' ');

/** The parts of a SCIM2 user resource we read. */
interface ScimResource {
  id: string;
  userName?: string;
  emails?: (string | { value: string })[];
  [WSO2_SCHEMA]?: { emailVerified?: boolean | string };
}

/** Asgardeo prefixes user names with their user store, e.g. "DEFAULT/2024cs086@...". */
const stripUserStore = (userName: string) => userName.replace(/^[^/]+\//, '');

function toScimUser(resource: ScimResource): ScimUser {
  const first = resource.emails?.[0];
  const email =
    (typeof first === 'string' ? first : first?.value) ?? stripUserStore(resource.userName ?? '');
  const verified = resource[WSO2_SCHEMA]?.emailVerified;
  return { id: resource.id, email, emailVerified: verified === true || verified === 'true' };
}

/** Splits a full name for Asgardeo's given / family name fields (both required there). */
function splitName(fullName: string): { givenName: string; familyName: string } {
  const parts = fullName.trim().split(/\s+/);
  const familyName = parts.length > 1 ? parts.pop()! : parts[0]!;
  return { givenName: parts.join(' '), familyName };
}

export function asgardeoScimClient(options: {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  fetch?: typeof fetch;
}): ScimClient {
  const doFetch = options.fetch ?? fetch;
  // The M2M token is reused until shortly before it expires. Each serverless instance keeps
  // its own copy; losing it only costs one extra token request.
  let cached: { token: string; expiresAt: number } | null = null;

  async function accessToken(): Promise<string> {
    if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
    const res = await doFetch(`${options.baseUrl}/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${btoa(`${options.clientId}:${options.clientSecret}`)}`,
      },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope: SCOPES }),
    });
    if (!res.ok) throw new ScimError(res.status, `Asgardeo token request failed (${res.status}).`);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    cached = { token: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  }

  async function scim(path: string, init: RequestInit = {}): Promise<Response> {
    return doFetch(`${options.baseUrl}/scim2${path}`, {
      ...init,
      headers: {
        Accept: 'application/scim+json',
        'Content-Type': 'application/scim+json',
        Authorization: `Bearer ${await accessToken()}`,
        ...init.headers,
      },
    });
  }

  async function failure(res: Response, action: string): Promise<ScimError> {
    // SCIM errors carry a `detail`; it is for our logs, not for app users.
    const detail = await res
      .json()
      .then((b: { detail?: string }) => b.detail)
      .catch(() => undefined);
    return new ScimError(
      res.status,
      `Asgardeo ${action} failed (${res.status})${detail ? `: ${detail}` : ''}.`,
    );
  }

  return {
    async createUser({ email, password, fullName }) {
      const res = await scim('/Users', {
        method: 'POST',
        body: JSON.stringify({
          schemas: [USER_SCHEMA, WSO2_SCHEMA],
          userName: `DEFAULT/${email}`,
          password,
          name: splitName(fullName),
          emails: [{ value: email, primary: true }],
          // Asgardeo sends the verification link and blocks sign-in until it is clicked.
          [WSO2_SCHEMA]: { verifyEmail: true },
        }),
      });
      if (!res.ok) throw await failure(res, 'create user');
      return toScimUser((await res.json()) as ScimResource);
    },

    async getUser(id) {
      const res = await scim(`/Users/${encodeURIComponent(id)}`);
      if (res.status === 404) return null;
      if (!res.ok) throw await failure(res, 'get user');
      return toScimUser((await res.json()) as ScimResource);
    },

    async findUserByEmail(email) {
      const filter = `userName eq "${email.replace(/"/g, '')}"`;
      const res = await scim(`/Users?filter=${encodeURIComponent(filter)}`);
      if (!res.ok) throw await failure(res, 'find user');
      const body = (await res.json()) as { Resources?: ScimResource[] };
      const match = body.Resources?.[0];
      return match ? toScimUser(match) : null;
    },

    async deleteUser(id) {
      const res = await scim(`/Users/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) throw await failure(res, 'delete user');
    },

    async resendVerification(email) {
      // Not SCIM: Asgardeo's code API, which issues a new code and emails the link again.
      // EMAIL_VERIFICATION is the scenario of users created with verifyEmail on.
      const res = await doFetch(`${options.baseUrl}/api/identity/user/v1.0/resend-code`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await accessToken()}`,
        },
        body: JSON.stringify({
          user: { username: email, realm: 'DEFAULT' },
          properties: [{ key: 'RecoveryScenario', value: 'EMAIL_VERIFICATION' }],
        }),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new ScimError(res.status, `Asgardeo resend code failed (${res.status}): ${detail}`);
      }
    },
  };
}
