import type { AuthenticatedUser } from './authenticated-user.interface.js';

export interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}
