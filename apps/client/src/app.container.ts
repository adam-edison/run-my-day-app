import { ServerConnectionClient } from './server-connection/api/server-connection.client';
import { readServerOrigin } from './server-connection/server-origin.config';
import type { AppClients } from './app.domain';
import { AuthenticationClient } from './authentication/api/authentication.client';
import { BetterAuthClient } from './authentication/api/better-auth.client';
import { SessionStateClient } from './authentication/api/session-state.client';
import { SignInReloadClient } from './authentication/api/sign-in-reload.client';
import { RememberedSignInClient } from './authentication/api/remembered-sign-in.client';
import { HealthApiClient } from './health/api/health-api.client';
import { TaskApiClient } from './task/api/task-api.client';

export function createAppClients(): AppClients {
  const serverOrigin = readServerOrigin();
  const serverConnection = new ServerConnectionClient({ serverOrigin });
  const betterAuth = new BetterAuthClient({ serverConnection });

  return {
    taskApi: new TaskApiClient({ serverConnection }),
    healthApi: new HealthApiClient({ serverConnection }),
    authentication: new AuthenticationClient({ betterAuth }),
    sessionState: new SessionStateClient({ betterAuth }),
    rememberedSignIn: new RememberedSignInClient(),
    signInReload: new SignInReloadClient(),
  };
}
