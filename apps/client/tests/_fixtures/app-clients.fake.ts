import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { HealthApiInterface } from '@run-my-day/core/health';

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
import { RoutineApiFake } from '../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../_fakes/task/task-api.fake';
import { TaskCommentApiFake } from '../_fakes/task-comment/task-comment-api.fake';

interface AppClientFakes {
  taskApi?: AppClients['taskApi'];
  taskCommentApi?: AppClients['taskCommentApi'];
  routineApi?: AppClients['routineApi'];
  healthApi?: HealthApiInterface;
  authentication?: AuthenticationInterface;
  session?: SessionStateInterface;
  rememberedSignIn?: RememberedSignInInterface;
  signInReload?: SignInReloadInterface;
}

export function createAppClientsFake({
  taskApi = new TaskApiFake(),
  taskCommentApi = new TaskCommentApiFake(),
  routineApi = new RoutineApiFake(),
  healthApi = new HealthApiFake(),
  authentication = new AuthenticationFake(),
  session = new SessionFake('unconfirmed'),
  rememberedSignIn = new RememberedSignInFake(),
  signInReload = new SignInReloadFake(),
}: AppClientFakes = {}): AppClients {
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn);
  const authenticationEffects = new AuthenticationEffectsClient(rememberedSignIn, signInReload);
  return {
    taskApi,
    taskCommentApi,
    routineApi,
    healthApi,
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
  };
}
