import { randomUUID } from 'node:crypto';
import { ScimError, type ScimClient, type ScimUser } from '../src/asgardeo/scim';

/**
 * In-memory stand-in for Asgardeo's SCIM2 API, so tests never call the real Asgardeo.
 * Like Asgardeo, it refuses a second user with the same user name (409).
 */
export class FakeScim implements ScimClient {
  users = new Map<string, ScimUser>();

  /** Adds a user directly, e.g. one that already exists in Asgardeo before a test. */
  add(email: string): ScimUser {
    const user = { id: randomUUID(), userName: email, email };
    this.users.set(user.id, user);
    return user;
  }

  async createUser(email: string): Promise<ScimUser> {
    if (await this.findUserByEmail(email)) throw new ScimError(409, 'User already exists.');
    return this.add(email);
  }

  async getUser(id: string): Promise<ScimUser | null> {
    return this.users.get(id) ?? null;
  }

  async findUserByEmail(email: string): Promise<ScimUser | null> {
    return [...this.users.values()].find((u) => u.userName === email) ?? null;
  }
}
