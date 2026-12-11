import { type User } from '../../../generated/prisma/client';

export interface TokenPayload {
  userId: User['id'];
}
