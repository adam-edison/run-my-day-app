import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { AppClients } from '../../src/app-clients.domain';
import type {
  AuthenticationClientInterface,
  RememberedSignInInterface,
  SessionReaderInterface,
  SignInReloadInterface,
} from '../../src/authentication/authentication.domain';
import type { HealthApiInterface } from '../../src/health/health.domain';

export function createAppClientsFake() {
  const taskApi: jest.Mocked<TaskApiInterface> = {
    listTasks: jest.fn(),
    createTask: jest.fn(),
  };
  const healthApi: jest.Mocked<HealthApiInterface> = {
    checkHealth: jest.fn(),
  };
  const session: jest.Mocked<SessionReaderInterface> = {
    getSnapshot: jest.fn(),
    subscribe: jest.fn(),
  };
  const authentication = {
    session,
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
  } satisfies jest.Mocked<AuthenticationClientInterface>;
  const rememberedSignIn: jest.Mocked<RememberedSignInInterface> = {
    isSaved: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const signInReload: jest.Mocked<SignInReloadInterface> = { reloadAtSignIn: jest.fn() };

  return {
    taskApi,
    healthApi,
    authentication,
    rememberedSignIn,
    signInReload,
  } satisfies AppClients;
}
