import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { HealthApiInterface } from '@run-my-day/core/health';

import type { AppClients } from '../../src/app.domain';
import { AuthenticationEffectsClient } from '../../src/authentication/api/authentication-effects.client';
import { RememberedSessionStateClient } from '../../src/authentication/api/remembered-session-state.client';
import { CopiedStepsClient } from '../../src/task/api/copied-steps.client';
import type {
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from '../../src/authentication/authentication.domain';
import type { DeviceTimeZoneInterface } from '../../src/day-and-time/day-and-time.domain';
import { AuthenticationFake } from '../_fakes/authentication/authentication.fake';
import { RememberedSignInFake } from '../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../_fakes/authentication/session.fake';
import { SignInReloadFake } from '../_fakes/authentication/sign-in-reload.fake';
import { DayAndTimeApiFake } from '../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../_fakes/day-and-time/device-time-zone.fake';
import { HealthApiFake } from '../_fakes/health/health-api.fake';
import { TaskApiFake } from '../_fakes/task/task-api.fake';

interface AppClientFakes {
  taskApi?: AppClients['taskApi'];
  healthApi?: HealthApiInterface;
  dayAndTimeApi?: DayAndTimeApiInterface;
  deviceTimeZone?: DeviceTimeZoneInterface;
  authentication?: AuthenticationInterface;
  session?: SessionStateInterface;
  rememberedSignIn?: RememberedSignInInterface;
  signInReload?: SignInReloadInterface;
}

export function createAppClientsFake({
  taskApi = new TaskApiFake(),
  healthApi = new HealthApiFake(),
  dayAndTimeApi = new DayAndTimeApiFake(),
  deviceTimeZone = new DeviceTimeZoneFake('America/New_York'),
  authentication = new AuthenticationFake(),
  session = new SessionFake('unconfirmed'),
  rememberedSignIn = new RememberedSignInFake(),
  signInReload = new SignInReloadFake(),
}: AppClientFakes = {}): AppClients {
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn);
  const authenticationEffects = new AuthenticationEffectsClient(rememberedSignIn, signInReload);
  return {
    taskApi,
    copiedSteps: new CopiedStepsClient(),
    healthApi,
    dayAndTimeApi,
    deviceTimeZone,
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
  };
}
