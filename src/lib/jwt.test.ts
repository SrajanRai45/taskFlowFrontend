import { describe, expect, it } from 'vitest';
import { decodeJwtPayload, extractUserIdFromToken, isTokenExpired } from './jwt';

function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('jwt utilities', () => {
  it('decodes valid JWT payloads and extracts UUID sub', () => {
    const uuid = '11111111-2222-3333-4444-555555555555';
    const token = makeJwt({ sub: uuid, exp: 2000000000 });
    expect(decodeJwtPayload(token)?.sub).toBe(uuid);
    expect(extractUserIdFromToken(token)).toBe(uuid);
    expect(isTokenExpired(token, 1700000000)).toBe(false);
    expect(isTokenExpired(token, 2100000000)).toBe(true);
  });

  it('returns null for non-UUID sub and malformed tokens', () => {
    const token = makeJwt({ sub: 'alex_student' });
    expect(extractUserIdFromToken(token)).toBeNull();
    expect(decodeJwtPayload('invalid')).toBeNull();
  });
});
