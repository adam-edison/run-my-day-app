import { createAuthClient } from 'better-auth/react';

import { readServerOrigin } from '../api/server-origin';

export const authenticationClient = createAuthClient({ baseURL: readServerOrigin() });
