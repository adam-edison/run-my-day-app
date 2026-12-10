import { createAuthClient } from 'better-auth/react';

import { readServerOrigin } from '../api/server-origin.client';

export const authenticationClient = createAuthClient({ baseURL: readServerOrigin() });
