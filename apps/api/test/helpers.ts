import { FACULTIES } from '@lostfind/shared';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { createApp } from '../src/app';
import { createTokenVerifier } from '../src/auth/tokens';
import { createPrisma } from '../src/db';
import type { Prisma } from '../src/generated/prisma/client';
import { FakeMailer } from './fakeMailer';
import { FakeScim } from './fakeScim';
import { testDatabaseUrl } from './testDatabase';

export const testPrisma = createPrisma(testDatabaseUrl());

// ---------- tokens ----------

/** Stand-ins for the Asgardeo issuer and our Mobile app's client id. */
export const ISSUER = 'https://asgardeo.test/t/lostfind/oauth2/token';
export const AUDIENCE = 'test-mobile-client-id';

// Tokens are signed with a key generated per test run, and checked by the same verifier
// code that checks real Asgardeo tokens, only with this key instead of Asgardeo's JWKS.
const { privateKey, publicKey } = await generateKeyPair('RS256');
const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256' }] });
export const testVerifier = createTokenVerifier({ issuer: ISSUER, audience: AUDIENCE, keys: jwks });

/** Signs an access token like Asgardeo's. Override any part to build a bad one. */
export async function signToken(
  sub: string,
  options: {
    issuer?: string;
    audience?: string;
    expiresIn?: string | number;
    key?: CryptoKey;
  } = {},
): Promise<string> {
  return new SignJWT({ email: `${sub}@example.test` })
    .setProtectedHeader({ alg: 'RS256' })
    .setSubject(sub)
    .setIssuer(options.issuer ?? ISSUER)
    .setAudience(options.audience ?? AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(options.expiresIn ?? '5m')
    .sign(options.key ?? privateKey);
}

// ---------- app and data ----------

/** The app wired to the test database, test tokens, a fresh fake Asgardeo and a fake mailer. */
export function makeApp() {
  const scim = new FakeScim();
  const mailer = new FakeMailer();
  return {
    app: createApp({ prisma: testPrisma, verifyToken: testVerifier, scim, mailer }),
    scim,
    mailer,
  };
}

/** Empties every table and puts the faculties back. Call in beforeEach. */
export async function resetDb(): Promise<void> {
  await testPrisma.$executeRawUnsafe(
    'TRUNCATE contact_reveals, notifications, post_photos, posts, users, faculties RESTART IDENTITY CASCADE',
  );
  await testPrisma.faculty.createMany({ data: FACULTIES.map((name) => ({ name })) });
}

let counter = 0;

/** Inserts a user (an approved UCSC student unless overridden) and returns the row. */
export async function createUser(
  overrides: Partial<Prisma.UserUncheckedCreateInput> & { facultyName?: string } = {},
) {
  const { facultyName = 'UCSC', ...fields } = overrides;
  const faculty = await testPrisma.faculty.findUniqueOrThrow({ where: { name: facultyName } });
  const n = ++counter;
  return testPrisma.user.create({
    data: {
      fullName: `Test Student ${n}`,
      gender: 'MALE',
      facultyId: faculty.id,
      degreeProgramme: 'B.Sc. in Computer Science',
      registrationNo: `2024/CS/${n}`,
      email: `2024cs${n}@stu.ucsc.cmb.ac.lk`,
      asgardeoUserId: `asgardeo-${n}`,
      status: 'APPROVED',
      ...fields,
    },
  });
}
