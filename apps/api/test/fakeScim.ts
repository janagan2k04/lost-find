import { randomUUID } from 'node:crypto';
import {
  ScimError,
  type CreateScimUserInput,
  type ScimClient,
  type ScimUser,
} from '../src/asgardeo/scim';

/**
 * In-memory stand-in for Asgardeo's SCIM2 API, so tests never call the real Asgardeo.
 * Like Asgardeo, it refuses a second user with the same email (409).
 */
export class FakeScim implements ScimClient {
  users = new Map<string, ScimUser>();

  /** Adds a user directly, e.g. one that already exists in Asgardeo before a test. */
  add(email: string, emailVerified = true): ScimUser {
    const user = { id: randomUUID(), email, emailVerified };
    this.users.set(user.id, user);
    return user;
  }

  /** What clicking the link in the verification email does. */
  verify(id: string): void {
    const user = this.users.get(id);
    if (user) user.emailVerified = true;
  }

  /** Every createUser call, so tests can check what would have been sent to Asgardeo. */
  created: CreateScimUserInput[] = [];

  async createUser(input: CreateScimUserInput): Promise<ScimUser> {
    this.created.push(input);
    const { email } = input;
    if ([...this.users.values()].some((u) => u.email === email)) {
      throw new ScimError(409, 'User already exists.');
    }
    return this.add(email, false);
  }

  async getUser(id: string): Promise<ScimUser | null> {
    return this.users.get(id) ?? null;
  }

  async findUserByEmail(email: string): Promise<ScimUser | null> {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }

  /** Emails Asgardeo would have sent a new verification link to. */
  resent: string[] = [];

  async resendVerification(email: string): Promise<void> {
    this.resent.push(email);
  }

  async deleteUser(id: string): Promise<void> {
    this.users.delete(id);
  }
}
