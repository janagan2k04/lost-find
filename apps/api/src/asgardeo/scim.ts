import { randomBytes } from 'node:crypto';

/**
 * Asgardeo user management over SCIM2, used to create and read Asgardeo users.
 * Routes depend on the `ScimClient` interface, so tests swap in an
 * in-memory fake and never call the real Asgardeo.
 */

export interface ScimUser {
  /** Asgardeo user id; the `sub` of that user's access tokens. */
  id: string;
  /** The address the user was created with. Unlike `email`, it can never change. */
  userName: string;
  /** Where Asgardeo sends the sign-in codes. */
  email: string;
}

export interface ScimClient {
  /** Creates a user who signs in with emailed codes. Asgardeo sends no email for this. */
  createUser(email: string): Promise<ScimUser>;
  /** Null if no such user. */
  getUser(id: string): Promise<ScimUser | null>;
  findUserByEmail(email: string): Promise<ScimUser | null>;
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

const USER_SCHEMA = 'urn:ietf:params:scim:schemas:core:2.0:User';

// Only what the API needs: create, read and list (search by email) users.
const SCOPES = [
  'internal_user_mgt_create',
  'internal_user_mgt_view',
  'internal_user_mgt_list',
].join(' ');

/** The parts of a SCIM2 user resource we read. */
interface ScimResource {
  id: string;
  userName?: string;
  emails?: (string | { value: string })[];
}

/** Asgardeo prefixes user names with their user store, e.g. "DEFAULT/2024cs086@...". */
const stripUserStore = (userName: string) => userName.replace(/^[^/]+\//, '');

function toScimUser(resource: ScimResource): ScimUser {
  const first = resource.emails?.[0];
  const userName = stripUserStore(resource.userName ?? '');
  const email = (typeof first === 'string' ? first : first?.value) ?? userName;
  return { id: resource.id, userName, email };
}

/**
 * Asgardeo requires a password for every user, but ours sign in with emailed codes only. This
 * one is random and thrown away, so nobody can ever sign in with it. The "Aa1" satisfies the
 * organisation's password policy whatever the random part is.
 */
const unusablePassword = () => `Aa1${randomBytes(18).toString('base64url')}`;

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
    async createUser(email) {
      const localPart = email.split('@')[0]!;
      const res = await scim('/Users', {
        method: 'POST',
        body: JSON.stringify({
          schemas: [USER_SCHEMA],
          userName: `DEFAULT/${email}`,
          password: unusablePassword(),
          // Asgardeo requires both names; the real name is kept in our own profile.
          name: { givenName: localPart, familyName: localPart },
          emails: [{ value: email, primary: true }],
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
  };
}
