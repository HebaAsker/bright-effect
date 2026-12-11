import { User, type UserDocument } from './user.model';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserDocument['role'];
}

export async function findByEmailWithSecret(email: string): Promise<UserDocument | null> {
  return User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
}

export async function findById(id: string): Promise<UserDocument | null> {
  return User.findById(id);
}

export async function countAdministrators(): Promise<number> {
  return User.countDocuments({ role: 'admin' });
}

export async function createUser(input: CreateUserInput): Promise<UserDocument> {
  return User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash: input.passwordHash,
    role: input.role ?? 'admin',
  });
}

export async function recordSuccessfulLogin(userId: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $set: { lastLoginAt: new Date() } });
}

export async function storeRefreshToken(
  userId: string,
  refreshTokenHash: string,
  expiresAt: Date,
): Promise<void> {
  await User.updateOne(
    { _id: userId },
    { $set: { refreshTokenHash, refreshTokenExpiresAt: expiresAt } },
  );
}

export async function clearRefreshToken(userId: string): Promise<void> {
  await User.updateOne(
    { _id: userId },
    { $set: { refreshTokenHash: null, refreshTokenExpiresAt: null } },
  );
}

export async function getStoredRefreshTokenHash(userId: string): Promise<string | null> {
  const user = await User.findById(userId).select('+refreshTokenHash');
  return user?.refreshTokenHash ?? null;
}

export async function setPasswordHash(userId: string, passwordHash: string): Promise<void> {
  // Bumping tokenVersion invalidates every access token that is already out.
  await User.updateOne(
    { _id: userId },
    {
      $set: { passwordHash, passwordChangedAt: new Date(), refreshTokenHash: null },
      $inc: { tokenVersion: 1 },
    },
  );
}
