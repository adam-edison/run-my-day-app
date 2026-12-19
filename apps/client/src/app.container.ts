import { ServerConnectionClient } from './server-connection/api/server-connection.client';
import { readServerOrigin } from './server-connection/server-origin.config';
import type { AppClients } from './app.domain';
import { AppUpdateClient } from './app-update/api/app-update.client';
import { ContractVersionCheckClient } from './app-update/api/contract-version-check.client';
import { AuthenticationClient } from './authentication/api/authentication.client';
import { AuthenticationEffectsClient } from './authentication/api/authentication-effects.client';
import { BetterAuthClient } from './authentication/api/better-auth.client';
import { KeptInputClient } from './authentication/api/kept-input.client';
import { PasswordStrengthClient } from './authentication/api/password-strength.client';
import { SessionStateClient } from './authentication/api/session-state.client';
import { SignInReloadClient } from './authentication/api/sign-in-reload.client';
import { RememberedSessionStateClient } from './authentication/api/remembered-session-state.client';
import { RememberedSignInClient } from './authentication/api/remembered-sign-in.client';
import { ClockClient } from './clock/api/clock.client';
import { DayAndTimeApiClient } from './day-and-time/api/day-and-time-api.client';
import { DeviceTimeZoneClient } from './day-and-time/api/device-time-zone.client';
import { DeviceDatabaseClient } from './device-database/api/device-database.client';
import { HealthApiClient } from './health/api/health-api.client';
import { HistoryApiClient } from './history/api/history-api.client';
import { IdClient } from './id/api/id.client';
import { MusicCatalogClient } from './music-library/api/music-catalog.client';
import { MusicFolderAccessClient } from './music-library/api/music-folder-access.client';
import { RoutineApiClient } from './routine/api/routine-api.client';
import { CopiedStepsClient } from './task/api/copied-steps.client';
import { TaskApiClient } from './task/api/task-api.client';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export function createAppClients(): AppClients {
  const serverOrigin = readServerOrigin();
  const contractVersionCheck = new ContractVersionCheckClient();
  const serverConnection = new ServerConnectionClient({
    serverOrigin,
    requestTimeoutMilliseconds: REQUEST_TIMEOUT_MILLISECONDS,
    contractVersionCheck,
  });
  const betterAuth = new BetterAuthClient({ serverConnection });
  const deviceDatabase = new DeviceDatabaseClient();

  const authentication = new AuthenticationClient({ betterAuth });
  const rememberedSignIn = new RememberedSignInClient();
  const session = new SessionStateClient({ betterAuth });
  serverConnection.onUnauthorized(() => session.recheck());
  const keptInput = new KeptInputClient();
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn, keptInput);
  const signInReload = new SignInReloadClient();
  const authenticationEffects = new AuthenticationEffectsClient(
    rememberedSignIn,
    signInReload,
    keptInput
  );

  return {
    taskApi: new TaskApiClient({ serverConnection }),
    copiedSteps: new CopiedStepsClient(),
    routineApi: new RoutineApiClient({ serverConnection }),
    historyApi: new HistoryApiClient({ serverConnection }),
    healthApi: new HealthApiClient({ serverConnection }),
    dayAndTimeApi: new DayAndTimeApiClient({ serverConnection }),
    musicCatalog: new MusicCatalogClient({ deviceDatabase }),
    musicFolderAccess: new MusicFolderAccessClient(),
    deviceTimeZone: new DeviceTimeZoneClient(),
    clock: new ClockClient(),
    ids: new IdClient(),
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
    keptInput,
    contractVersionCheck,
    appUpdate: new AppUpdateClient(),
    passwordStrength: new PasswordStrengthClient(),
  };
}
