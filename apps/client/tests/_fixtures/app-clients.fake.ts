import {
  createAuthenticationStore,
  type AuthenticationInterface,
} from '@run-my-day/core/authentication';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { AuthenticationEffectsClient } from '../../src/authentication/api/authentication-effects.client';
import type { AppClients } from '../../src/app.domain';
import type {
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

  const effects = new AuthenticationEffectsClient(rememberedSignIn, signInReload);
  const authenticationStore = createAuthenticationStore(authentication, effects);
  const clients = {
    taskApi,
    healthApi,
    authenticationStore,
    sessionState,
    rememberedSignIn,
  } satisfies AppClients;
  return { ...clients, authentication, signInReload };
}
