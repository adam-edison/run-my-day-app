import type { AuthenticationStore } from '@run-my-day/core/authentication';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type {
  RememberedSignInInterface,
  SessionStateInterface,
} from './authentication/authentication.domain';

export interface AppClients {
  taskApi: TaskApiInterface;
  healthApi: HealthApiInterface;
  authenticationStore: AuthenticationStore;
  sessionState: SessionStateInterface;
  rememberedSignIn: RememberedSignInInterface;
}
