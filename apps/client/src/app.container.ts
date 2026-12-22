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
import { AuthorizationPageClient } from './calendar/api/authorization-page.client';
import { CalendarApiClient } from './calendar/api/calendar-api.client';
import { ClockClient } from './clock/api/clock.client';
import { ConnectionEventsClient } from './connection/api/connection-events.client';
import { DayAndTimeApiClient } from './day-and-time/api/day-and-time-api.client';
import { DeviceDataClient } from './device-data/api/device-data.client';
import { DeviceDayAndTimeClient } from './device-data/api/device-day-and-time.client';
import { DeviceLoaderClient } from './device-data/api/device-loader.client';
import { DeviceRoutineClient } from './device-data/api/device-routine.client';
import { DeviceTaskClient } from './device-data/api/device-task.client';
import { DeviceUserClient } from './device-data/api/device-user.client';
import { readAppVersion } from './device-data/app-version.config';
import { SyncOutboxClient } from './device-data/api/sync-outbox.client';
import { SyncServerClient } from './device-data/api/sync-server.client';
import { TabLockClient } from './device-data/api/tab-lock.client';
import { DeviceTimeZoneClient } from './day-and-time/api/device-time-zone.client';
import { HealthApiClient } from './health/api/health-api.client';
import { HistoryApiClient } from './history/api/history-api.client';
import { IdClient } from './id/api/id.client';
import { MusicCatalogClient } from './music-library/api/music-catalog.client';
import { MusicFolderAccessClient } from './music-library/api/music-folder-access.client';
import { TracksPerPageClient } from './music-library/api/tracks-per-page.client';
import { RoutineApiClient } from './routine/api/routine-api.client';
import { RunLogApiClient } from './routine-run/api/run-log-api.client';
import { ClipboardClient } from './clipboard/api/clipboard.client';
import { ScreenWakeLockClient } from './screen-wake-lock/api/screen-wake-lock.client';
import { CopiedStepsClient } from './task/api/copied-steps.client';
import { TaskApiClient } from './task/api/task-api.client';
import { TaskViewApiClient } from './task-view/api/task-view-api.client';
import { TaskCommentApiClient } from './task-comment/api/task-comment-api.client';
import { ImagePickerClient } from './task-image/api/image-picker.client';
import { TaskImageApiClient } from './task-image/api/task-image-api.client';
import { ThemeChoiceClient } from './theme/api/theme-choice.client';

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

  const clock = new ClockClient();
  const ids = new IdClient();
  const serverApis = {
    taskApi: new TaskApiClient({ serverConnection }),
    routineApi: new RoutineApiClient({ serverConnection }),
    dayAndTimeApi: new DayAndTimeApiClient({ serverConnection }),
  };
  const deviceData = new DeviceDataClient(new DeviceUserClient(), readAppVersion());
  const syncServer = new SyncServerClient({ deviceData, serverApis, clock });
  const deviceLoader = new DeviceLoaderClient(deviceData, syncServer);
  const routineApi = new DeviceRoutineClient({ deviceLoader, ids, clock });

  return {
    taskApi: new DeviceTaskClient({ deviceLoader, ids, clock }),
    copiedSteps: new CopiedStepsClient(),
    taskViewApi: new TaskViewApiClient({ serverConnection, routineApi }),
    routineApi,
    taskCommentApi: new TaskCommentApiClient({ serverConnection }),
    taskImageApi: new TaskImageApiClient({ serverConnection }),
    imagePicker: new ImagePickerClient(),
    historyApi: new HistoryApiClient({ serverConnection }),
    runLogApi: new RunLogApiClient({ serverConnection }),
    healthApi: new HealthApiClient({ serverConnection }),
    connectionEvents: new ConnectionEventsClient(),
    dayAndTimeApi: new DeviceDayAndTimeClient(deviceLoader, serverApis.dayAndTimeApi),
    calendarApi: new CalendarApiClient({ serverConnection }),
    authorizationPage: new AuthorizationPageClient(),
    musicCatalog: new MusicCatalogClient({ deviceData }),
    musicFolderAccess: new MusicFolderAccessClient(),
    deviceTimeZone: new DeviceTimeZoneClient(),
    deviceData,
    tabLock: new TabLockClient(),
    syncApis: { outbox: new SyncOutboxClient(deviceData), syncServer },
    clock,
    clipboard: new ClipboardClient(),
    screenWakeLock: new ScreenWakeLockClient(),
    ids,
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
    keptInput,
    contractVersionCheck,
    appUpdate: new AppUpdateClient(),
    passwordStrength: new PasswordStrengthClient(),
    themeChoice: new ThemeChoiceClient(),
    tracksPerPage: new TracksPerPageClient(),
  };
}
