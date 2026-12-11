import type { PublicUser } from '../users/user.types';

export interface AuthSession {
  user: PublicUser;
  csrfToken: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
