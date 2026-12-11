import {
  createAuthenticationStore,
  type AuthenticationInterface,
} from '@run-my-day/core/authentication';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { AppClients } from '../../src/app.domain';
import { AuthenticationEffectsClient } from '../../src/authentication/api/authentication-effects.client';
import { RememberedSessionStateClient } from '../../src/authentication/api/remembered-session-state.client';
import type {
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from '../../src/authentication/authentication.domain';
import { AuthenticationFake } from '../_fakes/authentication/authentication.fake';
import { RememberedSignInFake } from '../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../_fakes/authentication/session.fake';
import { SignInReloadFake } from '../_fakes/authentication/sign-in-reload.fake';
import { HealthApiFake } from '../_fakes/health/health-api.fake';
import { TaskApiFake } from '../_fakes/task/task-api.fake';

interface AppClientFakes {
  taskApi?: TaskApiInterface;
  healthApi?: HealthApiInterface;
  authentication?: AuthenticationInterface;
  session?: SessionStateInterface;
  rememberedSignIn?: RememberedSignInInterface;
  signInReload?: SignInReloadInterface;
}

export function createAppClientsFake({
  taskApi = new TaskApiFake(),
  healthApi = new HealthApiFake(),
  authentication = new AuthenticationFake(),
  session = new SessionFake('unconfirmed'),
  rememberedSignIn = new RememberedSignInFake(),
  signInReload = new SignInReloadFake(),
}: AppClientFakes = {}): AppClients {
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn);
  const effects = new AuthenticationEffectsClient(rememberedSignIn, signInReload);
  const authenticationStore = createAuthenticationStore(authentication, effects);

  return { taskApi, healthApi, authenticationStore, sessionState, rememberedSignIn };
}
