import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type {
  AuthenticationInterface,
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from './authentication/authentication.domain';
import type { HealthApiInterface } from './health/health.domain';

export interface AppClients {
  taskApi: TaskApiInterface;
  healthApi: HealthApiInterface;
  authentication: AuthenticationInterface;
  sessionState: SessionStateInterface;
  rememberedSignIn: RememberedSignInInterface;
  signInReload: SignInReloadInterface;
}
