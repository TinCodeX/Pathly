import type { PersistedRole, UserStatus } from '@pathly/shared';
import type { RequestWithId } from '../request-id.middleware';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  roles: PersistedRole[];
}

export interface AuthenticatedSession {
  id: string;
  expiresAt: Date;
}

export interface AuthContext {
  user: AuthenticatedUser;
  session: AuthenticatedSession;
}

export interface RequestWithAuth extends RequestWithId {
  auth?: AuthContext;
}
