import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

/** What the API takes from a verified Asgardeo access token. */
export interface TokenClaims {
  /** The Asgardeo user id; matches users.asgardeo_user_id. */
  sub: string;
  email?: string;
}

/** Verifies an access token and returns its claims, or throws. */
export type VerifyToken = (token: string) => Promise<TokenClaims>;

/**
 * Checks signature, issuer, audience and expiry. `keys` is the key set to check the
 * signature against: Asgardeo's JWKS in production, a locally generated key in tests.
 */
export function createTokenVerifier(options: {
  issuer: string;
  audience: string;
  keys: JWTVerifyGetKey;
}): VerifyToken {
  return async (token) => {
    const { payload } = await jwtVerify(token, options.keys, {
      issuer: options.issuer,
      audience: options.audience,
      algorithms: ['RS256'],
      clockTolerance: 5,
    });
    if (!payload.sub) throw new Error('Token has no subject.');
    return {
      sub: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
  };
}

/**
 * The verifier for real Asgardeo tokens. jose fetches the JWKS on first use and caches it,
 * refetching only when a token arrives signed with a key it hasn't seen (key rotation).
 */
export function asgardeoTokenVerifier(baseUrl: string, clientId: string): VerifyToken {
  return createTokenVerifier({
    issuer: `${baseUrl}/oauth2/token`,
    audience: clientId,
    keys: createRemoteJWKSet(new URL(`${baseUrl}/oauth2/jwks`)),
  });
}
