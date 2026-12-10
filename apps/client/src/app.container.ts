import { createRpcClient } from './api/api.client';
import { readServerOrigin } from './api/server-origin.config';
import type { AppClients } from './app-clients.domain';
import { AuthenticationClient } from './authentication/authentication.client';
import { SignInReloadClient } from './authentication/reload-at-sign-in.client';
import { RememberedSignInClient } from './authentication/remembered-sign-in.client';
import { HealthApiClient } from './health/health-api.client';
import { TaskApiClient } from './task/task-api.client';

export function createAppClients(): AppClients {
  const serverOrigin = readServerOrigin();
  const rpcClient = createRpcClient(serverOrigin);

  return {
    taskApi: new TaskApiClient({ rpcClient }),
    healthApi: new HealthApiClient({ rpcClient }),
    authentication: new AuthenticationClient(serverOrigin),
    rememberedSignIn: new RememberedSignInClient(),
    signInReload: new SignInReloadClient(),
  };
}
