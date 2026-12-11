import { AppError } from '../../common/errors/AppError';
import { verifyPassword } from './password.service';
import {
  createCsrfToken,
  hashRefreshToken,
  refreshTokenTtlMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  safeCompare,
} from './token.service';
import {
  clearRefreshToken,
  findByEmailWithSecret,
  findById,
  getStoredRefreshTokenHash,
  recordSuccessfulLogin,
  storeRefreshToken,
} from '../users/user.service';
import { toPublicUser } from '../users/user.mapper';
import type { AuthSession, LoginInput } from './auth.types';

export interface IssuedSession extends AuthSession {
  accessToken: string;
  refreshToken: string;
}

/**
 * Signs a session for the given user id. Both tokens carry the user's token
 * version, which is how a password change ends every session at once.
 */
async function issueSession(userId: string, user: Awaited<ReturnType<typeof findById>>): Promise<IssuedSession> {
  if (!user) {
    throw new AppError('UNAUTHENTICATED', 'This account no longer exists');
  }

  const accessToken = signAccessToken({
    sub: userId,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });

  const refreshToken = signRefreshToken({
    sub: userId,
    tokenVersion: user.tokenVersion,
  });

  await storeRefreshToken(userId, hashRefreshToken(refreshToken), new Date(Date.now() + refreshTokenTtlMs));

  return {
    user: toPublicUser(user),
    csrfToken: createCsrfToken(),
    accessToken,
    refreshToken,
  };
}

export async function login(input: LoginInput): Promise<IssuedSession> {
  const user = await findByEmailWithSecret(input.email);

  // Same message and comparable work for unknown email and wrong password, so
  // the endpoint cannot be used to discover which accounts exist.
  if (!user) {
    await verifyPassword('$argon2id$v=19$m=65536,t=3,p=4$c2FsdHNhbHRzYWx0c2FsdA$0000000000000000000000000000000000000000000', input.password);
    throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  const passwordMatches = await verifyPassword(user.passwordHash, input.password);
  if (!passwordMatches) {
    throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  if (user.status !== 'active') {
    throw new AppError('FORBIDDEN', 'This account has been suspended');
  }

  await recordSuccessfulLogin(user._id.toString());

  return issueSession(user._id.toString(), user);
}

/**
 * Rotates the session. A refresh token that does not match the stored hash
 * means an older token was replayed, so the session is ended instead of
 * silently issuing a new pair.
 */
export async function refresh(refreshToken: string | undefined): Promise<IssuedSession> {
  if (!refreshToken) {
    throw new AppError('UNAUTHENTICATED', 'No session to refresh');
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    throw new AppError('UNAUTHENTICATED', 'Your session has expired, please sign in again');
  }

  const user = await findById(payload.sub);
  if (!user || user.status !== 'active') {
    throw new AppError('UNAUTHENTICATED', 'This account cannot sign in');
  }

  const storedHash = await getStoredRefreshTokenHash(payload.sub);
  const presentedHash = hashRefreshToken(refreshToken);

  if (!storedHash || !safeCompare(storedHash, presentedHash)) {
    await clearRefreshToken(payload.sub);
    throw new AppError('UNAUTHENTICATED', 'Your session has ended, please sign in again');
  }

  return issueSession(payload.sub, user);
}

export async function logout(userId: string): Promise<void> {
  await clearRefreshToken(userId);
}

export async function currentSession(userId: string): Promise<AuthSession> {
  const user = await findById(userId);
  if (!user) {
    throw new AppError('UNAUTHENTICATED', 'This account no longer exists');
  }

  return { user: toPublicUser(user), csrfToken: createCsrfToken() };
}
