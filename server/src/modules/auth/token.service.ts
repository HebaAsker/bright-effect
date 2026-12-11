import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import type { UserRole } from '../users/user.model';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  tokenVersion: number;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  tokenVersion: number;
  type: 'refresh';
}

export const accessTokenTtlMs = env.ACCESS_TOKEN_TTL_MINUTES * 60 * 1000;
export const refreshTokenTtlMs = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL_MINUTES * 60,
  });
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type' | 'jti'>): string {
  return jwt.sign(
    { ...payload, type: 'refresh', jti: randomBytes(16).toString('hex') },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 },
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    if (typeof decoded === 'string' || decoded.type !== 'access') {
      return null;
    }
    return decoded as unknown as AccessTokenPayload;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
    if (typeof decoded === 'string' || decoded.type !== 'refresh') {
      return null;
    }
    return decoded as unknown as RefreshTokenPayload;
  } catch {
    return null;
  }
}

/** Refresh tokens are stored hashed, so a database leak does not hand over sessions. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) {
    return false;
  }
  return timingSafeEqual(bufferA, bufferB);
}

export function createCsrfToken(): string {
  return randomBytes(32).toString('hex');
}
