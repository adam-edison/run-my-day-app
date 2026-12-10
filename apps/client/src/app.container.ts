import { ServerConnectionClient } from './server-connection/api/server-connection.client';
import { readServerOrigin } from './server-connection/server-origin.config';
import type { AppClients } from './app-clients.domain';
import { AuthenticationClient } from './authentication/api/authentication.client';
import { SignInReloadClient } from './authentication/api/sign-in-reload.client';
import { RememberedSignInClient } from './authentication/api/remembered-sign-in.client';
import { HealthApiClient } from './health/api/health-api.client';
import { TaskApiClient } from './task/api/task-api.client';

export function createAppClients(): AppClients {
  const serverOrigin = readServerOrigin();
  const serverConnection = new ServerConnectionClient({ serverOrigin });

  return {
    taskApi: new TaskApiClient({ serverConnection }),
    healthApi: new HealthApiClient({ serverConnection }),
    authentication: new AuthenticationClient({ serverConnection }),
    rememberedSignIn: new RememberedSignInClient(),
    signInReload: new SignInReloadClient(),
  };
}
