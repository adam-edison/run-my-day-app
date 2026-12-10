import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type {
  AuthenticationClientInterface,
  RememberedSignInInterface,
  SignInReloadInterface,
} from './authentication/authentication.domain';
import type { HealthApiInterface } from './health/health.domain';

export interface AppClients {
  taskApi: TaskApiInterface;
  healthApi: HealthApiInterface;
  authentication: AuthenticationClientInterface;
  rememberedSignIn: RememberedSignInInterface;
  signInReload: SignInReloadInterface;
}
