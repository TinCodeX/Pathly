import { SetMetadata } from '@nestjs/common';
import type { PersistedRole } from '@pathly/shared';

export const ROLES_METADATA_KEY = 'pathly:roles';

export const Roles = (...roles: PersistedRole[]) => SetMetadata(ROLES_METADATA_KEY, roles);
