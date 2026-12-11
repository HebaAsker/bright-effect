import type { UserDocument } from './user.model';
import type { PublicUser } from './user.types';

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
