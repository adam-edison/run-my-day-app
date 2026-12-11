import { ServerConnectionClient } from './server-connection/api/server-connection.client';
import { readServerOrigin } from './server-connection/server-origin.config';
import type { AppClients } from './app.domain';
import { AuthenticationClient } from './authentication/api/authentication.client';
import { AuthenticationEffectsClient } from './authentication/api/authentication-effects.client';
import { BetterAuthClient } from './authentication/api/better-auth.client';
import { SessionStateClient } from './authentication/api/session-state.client';
import { SignInReloadClient } from './authentication/api/sign-in-reload.client';
import { RememberedSessionStateClient } from './authentication/api/remembered-session-state.client';
import { RememberedSignInClient } from './authentication/api/remembered-sign-in.client';
import { HealthApiClient } from './health/api/health-api.client';
import { RoutineApiClient } from './routine/api/routine-api.client';
import { TaskApiClient } from './task/api/task-api.client';
import { TaskCommentApiClient } from './task-comment/api/task-comment-api.client';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export function createAppClients(): AppClients {
  const serverOrigin = readServerOrigin();
  const serverConnection = new ServerConnectionClient({
    serverOrigin,
    requestTimeoutMilliseconds: REQUEST_TIMEOUT_MILLISECONDS,
  });
  const betterAuth = new BetterAuthClient({ serverConnection });

  const authentication = new AuthenticationClient({ betterAuth });
  const rememberedSignIn = new RememberedSignInClient();
  const session = new SessionStateClient({ betterAuth });
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn);
  const signInReload = new SignInReloadClient();
  const authenticationEffects = new AuthenticationEffectsClient(rememberedSignIn, signInReload);

  return {
    taskApi: new TaskApiClient({ serverConnection }),
    taskCommentApi: new TaskCommentApiClient({ serverConnection }),
    routineApi: new RoutineApiClient({ serverConnection }),
    healthApi: new HealthApiClient({ serverConnection }),
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
  };
}
