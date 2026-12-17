import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';
import type { TaskViewApiInterface } from '@run-my-day/core/task-view-picker';

import type { AppClients } from '../../src/app.domain';
import { AuthenticationEffectsClient } from '../../src/authentication/api/authentication-effects.client';
import { KeptInputClient } from '../../src/authentication/api/kept-input.client';
import { RememberedSessionStateClient } from '../../src/authentication/api/remembered-session-state.client';
import { CopiedStepsClient } from '../../src/task/api/copied-steps.client';
import type {
  PasswordStrengthInterface,
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from '../../src/authentication/authentication.domain';
import type { ClockClientInterface } from '../../src/clock/clock.domain';
import type { DeviceTimeZoneInterface } from '../../src/day-and-time/day-and-time.domain';
import type { IdClientInterface } from '../../src/id/id.domain';
import type { ScreenWakeLockInterface } from '../../src/screen-wake-lock/screen-wake-lock.domain';
import { AuthenticationFake } from '../_fakes/authentication/authentication.fake';
import { PasswordStrengthFake } from '../_fakes/authentication/password-strength.fake';
import { RememberedSignInFake } from '../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../_fakes/authentication/session.fake';
import { SignInReloadFake } from '../_fakes/authentication/sign-in-reload.fake';
import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../_fakes/day-and-time/device-time-zone.fake';
import { HealthApiFake } from '../_fakes/health/health-api.fake';
import { HistoryApiFake } from '../_fakes/history/history-api.fake';
import { IdClientFake } from '../_fakes/id/id-client.fake';
import { ScreenWakeLockFake } from '../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { RoutineApiFake } from '../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../_fakes/task-view/task-view-api.fake';
import { AppUpdateFake } from '../_fakes/app-update/app-update.fake';
import { ContractVersionCheckClient } from '../../src/app-update/api/contract-version-check.client';
import type {
  AppUpdateInterface,
  ContractVersionCheckInterface,
} from '../../src/app-update/app-update.domain';

interface AppClientFakes {
  taskApi?: AppClients['taskApi'];
  taskViewApi?: TaskViewApiInterface;
  routineApi?: AppClients['routineApi'];
  healthApi?: HealthApiInterface;
  historyApi?: HistoryApiInterface;
  dayAndTimeApi?: DayAndTimeApiInterface;
  deviceTimeZone?: DeviceTimeZoneInterface;
  clock?: ClockClientInterface;
  screenWakeLock?: ScreenWakeLockInterface;
  ids?: IdClientInterface;
  authentication?: AuthenticationInterface;
  session?: SessionStateInterface;
  rememberedSignIn?: RememberedSignInInterface;
  signInReload?: SignInReloadInterface;
  contractVersionCheck?: ContractVersionCheckInterface;
  appUpdate?: AppUpdateInterface;
  passwordStrength?: PasswordStrengthInterface;
}

export function createAppClientsFake(fakes: AppClientFakes = {}): AppClients {
  const dataClients = createDataClientsFake(fakes);
  const deviceClients = createDeviceClientsFake(fakes);
  const authenticationClients = createAuthenticationClientsFake(fakes);
  const appUpdateClients = createAppUpdateClientsFake(fakes);
  return { ...dataClients, ...deviceClients, ...authenticationClients, ...appUpdateClients };
}

function createAppUpdateClientsFake({
  contractVersionCheck = new ContractVersionCheckClient(),
  appUpdate = new AppUpdateFake(),
}: AppClientFakes) {
  return { contractVersionCheck, appUpdate };
}

function createDataClientsFake({
  taskApi = new TaskApiFake(),
  taskViewApi = new TaskViewApiFake(),
  routineApi = new RoutineApiFake(),
  healthApi = new HealthApiFake(),
  historyApi = new HistoryApiFake(),
  dayAndTimeApi = new DayAndTimeApiFake(),
}: AppClientFakes) {
  const copiedSteps = new CopiedStepsClient();
  return {
    taskApi,
    taskViewApi,
    routineApi,
    copiedSteps,
    healthApi,
    historyApi,
    dayAndTimeApi,
  };
}

function createDeviceClientsFake({
  deviceTimeZone = new DeviceTimeZoneFake('America/New_York'),
  clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z')),
  screenWakeLock = new ScreenWakeLockFake(),
  ids = new IdClientFake(),
}: AppClientFakes) {
  return { deviceTimeZone, clock, screenWakeLock, ids };
}

function createAuthenticationClientsFake({
  authentication = new AuthenticationFake(),
  session = new SessionFake('unconfirmed'),
  rememberedSignIn = new RememberedSignInFake(),
  signInReload = new SignInReloadFake(),
  passwordStrength = new PasswordStrengthFake(),
}: AppClientFakes) {
  const keptInput = new KeptInputClient();
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn, keptInput);
  const authenticationEffects = new AuthenticationEffectsClient(
    rememberedSignIn,
    signInReload,
    keptInput
  );
  return {
    keptInput,
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
    passwordStrength,
  };
}
