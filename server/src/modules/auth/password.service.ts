import argon2 from 'argon2';

const MIN_LENGTH = 12;

const obviousPatterns = ['password', '123456', 'qwerty', 'bright effect', 'brighteffect', 'admin'];

export interface PasswordProblem {
  message: string;
}

/**
 * A deliberately small policy: long enough to matter, not a list of character
 * class rules that push people towards predictable substitutions.
 */
export function checkPasswordStrength(password: string): PasswordProblem[] {
  const problems: PasswordProblem[] = [];
  const lowered = password.toLowerCase();

  if (password.length < MIN_LENGTH) {
    problems.push({ message: `Password must be at least ${MIN_LENGTH} characters long` });
  }
  if (obviousPatterns.some((pattern) => lowered.includes(pattern))) {
    problems.push({ message: 'Password contains a word that is too easy to guess' });
  }
  if (new Set(password).size < 6) {
    problems.push({ message: 'Password repeats too few distinct characters' });
  }

  return problems;
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}
