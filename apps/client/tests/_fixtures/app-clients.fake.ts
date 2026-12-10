import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { AppClients } from '../../src/app.domain';
import type {
  AuthenticationInterface,
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from '../../src/authentication/authentication.domain';
import type { HealthApiInterface } from '../../src/health/health.domain';
import { createSessionFake } from './authentication/session.fake';

export function createAppClientsFake() {
  const taskApi: jest.Mocked<TaskApiInterface> = {
    listTasks: jest.fn(),
    createTask: jest.fn(),
  };
  const healthApi: jest.Mocked<HealthApiInterface> = {
    checkHealth: jest.fn(),
  };
  const sessionState: SessionStateInterface = createSessionFake('unconfirmed');
  const authentication = {
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
  } satisfies AuthenticationInterface;
  const rememberedSignIn: jest.Mocked<RememberedSignInInterface> = {
    isSaved: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const signInReload: jest.Mocked<SignInReloadInterface> = { reloadSignIn: jest.fn() };

  return {
    taskApi,
    healthApi,
    authentication,
    sessionState,
    rememberedSignIn,
    signInReload,
  } satisfies AppClients;
}
