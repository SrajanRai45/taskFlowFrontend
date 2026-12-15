export interface JwtClaims {
  sub?: string;
  user_id?: string;
  username?: string;
  exp?: number;
  [key: string]: unknown;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Decodes the payload segment of a JWT without verifying signature.
 * Used client-side solely to inspect user identifiers and expiration.
 */
export function decodeJwtPayload(token: string): JwtClaims | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null) return null;
    return parsed as JwtClaims;
  } catch {
    return null;
  }
}

export function extractUserIdFromToken(token: string): string | null {
  const claims = decodeJwtPayload(token);
  if (!claims) return null;
  if (typeof claims.user_id === 'string' && claims.user_id.length > 0) {
    return claims.user_id;
  }
  if (typeof claims.sub === 'string' && UUID_REGEX.test(claims.sub)) {
    return claims.sub;
  }
  return null;
}

export function isTokenExpired(token: string, nowSeconds: number = Date.now() / 1000): boolean {
  const claims = decodeJwtPayload(token);
  if (!claims || typeof claims.exp !== 'number') return false;
  return claims.exp <= nowSeconds;
}
