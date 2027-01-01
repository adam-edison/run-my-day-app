import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';
import type { RunLogApiInterface, RunStoreInterface } from '@run-my-day/core/routine-run';
import type { TaskViewApiInterface } from '@run-my-day/core/task-view-picker';
import type { TaskCommentApiInterface } from '@run-my-day/core/task-comment-list';
import type { TaskImageApiInterface } from '@run-my-day/core/task-image';

import type { AppClients } from '../../src/app.domain';
import { CopiedStepsClient } from '../../src/task/api/copied-steps.client';
import { PageReturnClient } from '../../src/device-data/api/page-return.client';
import { TabLockClient } from '../../src/device-data/api/tab-lock.client';
import type {
  PasswordStrengthInterface,
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from '../../src/authentication/authentication.domain';
import type { AuthorizationPageInterface } from '../../src/calendar/calendar.domain';
import type { ConnectionEventsInterface } from '../../src/connection/connection.domain';
import type { ClockClientInterface } from '../../src/clock/clock.domain';
import type { DeviceTimeZoneInterface } from '../../src/day-and-time/day-and-time.domain';
import type { IdClientInterface } from '../../src/id/id.domain';
import { createAuthenticationClientsFake } from './authentication/authentication-clients.fake';
import {
  type AnnouncementClients,
  createAnnouncementClientsFake,
} from '../_fakes/announcement/announcement-clients.fake';
import { AuthorizationPageFake } from '../_fakes/calendar/authorization-page.fake';
import { CalendarApiFake } from '../_fakes/calendar/calendar-api.fake';
import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../_fakes/day-and-time/device-time-zone.fake';
import { DeviceDataFake } from '../_fakes/device-data/device-data.fake';
import { ChangeStreamFake } from '../_fakes/device-data/change-stream.fake';
import { createSyncApisFake } from '../_fakes/device-data/sync-apis.fake';
import { ConnectionEventsFake } from '../_fakes/connection/connection-events.fake';
import { HealthApiFake } from '../_fakes/health/health-api.fake';
import { HistoryApiFake } from '../_fakes/history/history-api.fake';
import { createRunClientsFake } from '../_fakes/routine-run/run-clients.fake';
import { IdClientFake } from '../_fakes/id/id-client.fake';
import { MusicCatalogFake } from '../_fakes/music-library/music-catalog.fake';
import { MusicFolderAccessFake } from '../_fakes/music-library/music-folder-access.fake';
import { TrackPlaysFake } from '../_fakes/music-library/track-plays.fake';
import { MusicSoundFake } from '../_fakes/music-player/music-sound.fake';
import { MusicStoreFake } from '../_fakes/music-player/music-store.fake';
import { TracksPerPageFake } from '../_fakes/music-library/tracks-per-page.fake';
import { ClipboardFake } from '../_fakes/clipboard/clipboard.fake';
import { ScreenWakeLockFake } from '../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { BlockApiFake } from '../_fakes/block/block-api.fake';
import { LabelApiFake } from '../_fakes/label/label-api.fake';
import { PlaylistApiFake } from '../_fakes/playlist/playlist-api.fake';
import { RoutineApiFake } from '../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../_fakes/task/task-api.fake';
import { TaskListApiFake } from '../_fakes/task/task-list-api.fake';
import { TaskViewApiFake } from '../_fakes/task-view/task-view-api.fake';
import { TaskCommentApiFake } from '../_fakes/task-comment/task-comment-api.fake';
import { ImagePickerFake } from '../_fakes/task-image/image-picker.fake';
import { TaskImageApiFake } from '../_fakes/task-image/task-image-api.fake';
import type { ImagePickerInterface } from '../../src/task-image/task-image.domain';
import { AppUpdateFake } from '../_fakes/app-update/app-update.fake';
import { ThemeChoiceFake } from '../_fakes/theme/theme-choice.fake';
import { ContractVersionCheckClient } from '../../src/app-update/api/contract-version-check.client';

interface AppClientFakes
  extends Partial<AnnouncementClients>, Partial<Pick<AppClients, 'themeChoice' | 'areaMemory'>> {
  taskApi?: AppClients['taskApi'];
  taskListApi?: AppClients['taskListApi'];
  taskViewApi?: TaskViewApiInterface;
  routineApi?: AppClients['routineApi'];
  playlistApi?: AppClients['playlistApi'];
  blockApi?: AppClients['blockApi'];
  labelApi?: AppClients['labelApi'];
  taskCommentApi?: TaskCommentApiInterface;
  taskImageApi?: TaskImageApiInterface;
  imagePicker?: ImagePickerInterface;
  healthApi?: HealthApiInterface;
  connectionEvents?: ConnectionEventsInterface;
  historyApi?: HistoryApiInterface;
  runLogApi?: RunLogApiInterface;
  runStore?: RunStoreInterface;
  dayAndTimeApi?: DayAndTimeApiInterface;
  musicCatalog?: AppClients['musicCatalog'];
  musicFolderAccess?: AppClients['musicFolderAccess'];
  trackPlays?: AppClients['trackPlays'];
  musicSound?: AppClients['musicSound'];
  musicStore?: AppClients['musicStore'];
  calendarApi?: AppClients['calendarApi'];
  authorizationPage?: AuthorizationPageInterface;
  deviceTimeZone?: DeviceTimeZoneInterface;
  clock?: ClockClientInterface;
  clipboard?: AppClients['clipboard'];
  screenWakeLock?: AppClients['screenWakeLock'];
  ids?: IdClientInterface;
  authentication?: AuthenticationInterface;
  session?: SessionStateInterface;
  rememberedSignIn?: RememberedSignInInterface;
  signInReload?: SignInReloadInterface;
  contractVersionCheck?: AppClients['contractVersionCheck'];
  appUpdate?: AppClients['appUpdate'];
  passwordStrength?: PasswordStrengthInterface;
  changeStream?: AppClients['changeStream'];
}

export function createAppClientsFake(fakes: AppClientFakes = {}): AppClients {
  const dataClients = createDataClientsFake(fakes);
  const deviceClients = createDeviceClientsFake(fakes);
  const taskListApi =
    fakes.taskListApi ?? new TaskListApiFake({ ...dataClients, ...deviceClients });
  const musicClients = createMusicClientsFake(fakes);
  const { musicStore } = musicClients;
  const authenticationClients = createAuthenticationClientsFake({ ...fakes, musicStore });
  return {
    ...dataClients,
    taskListApi,
    ...deviceClients,
    ...createRunClientsFake(fakes),
    ...authenticationClients,
    ...createAppUpdateClientsFake(fakes),
    ...createCalendarClientsFake(fakes),
    connectionEvents: fakes.connectionEvents ?? new ConnectionEventsFake(),
    ...musicClients,
    ...createAnnouncementClientsFake(fakes),
  };
}

function createCalendarClientsFake({
  calendarApi = new CalendarApiFake(),
  authorizationPage = new AuthorizationPageFake(),
}: AppClientFakes) {
  return { calendarApi, authorizationPage };
}

function createMusicClientsFake({
  musicCatalog = new MusicCatalogFake(),
  musicFolderAccess = new MusicFolderAccessFake(),
  trackPlays = new TrackPlaysFake(),
  musicSound = new MusicSoundFake(),
  musicStore = new MusicStoreFake(),
}: AppClientFakes) {
  const tracksPerPage = new TracksPerPageFake();
  return { musicCatalog, musicFolderAccess, trackPlays, musicSound, musicStore, tracksPerPage };
}

function createAppUpdateClientsFake({
  contractVersionCheck = new ContractVersionCheckClient(),
  appUpdate = new AppUpdateFake(),
}: AppClientFakes) {
  return { contractVersionCheck, appUpdate };
}

function createDataClientsFake(fakes: AppClientFakes) {
  const itemClients = createItemClientsFake(fakes);
  const settingClients = createSettingClientsFake(fakes);
  const imageClients = createImageClientsFake(fakes);
  const copiedSteps = new CopiedStepsClient();
  return { ...itemClients, ...settingClients, ...imageClients, copiedSteps };
}

function createImageClientsFake({
  taskImageApi = new TaskImageApiFake(),
  imagePicker = new ImagePickerFake(),
}: AppClientFakes) {
  return { taskImageApi, imagePicker };
}

function createItemClientsFake({
  taskApi = new TaskApiFake(),
  taskViewApi = new TaskViewApiFake(),
  routineApi = new RoutineApiFake(),
  playlistApi = new PlaylistApiFake(),
  blockApi = new BlockApiFake(),
  labelApi = new LabelApiFake(),
  taskCommentApi = new TaskCommentApiFake(),
  historyApi = new HistoryApiFake(),
}: AppClientFakes) {
  const listApis = { taskApi, taskViewApi, routineApi, playlistApi, blockApi, labelApi };
  return { ...listApis, taskCommentApi, historyApi };
}

function createSettingClientsFake({
  healthApi = new HealthApiFake(),
  dayAndTimeApi = new DayAndTimeApiFake(),
}: AppClientFakes) {
  return { healthApi, dayAndTimeApi };
}

function createDeviceClientsFake({
  deviceTimeZone = new DeviceTimeZoneFake('America/New_York'),
  clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z')),
  clipboard = new ClipboardFake(),
  screenWakeLock = new ScreenWakeLockFake(),
  ids = new IdClientFake(),
  themeChoice = new ThemeChoiceFake(),
  changeStream = new ChangeStreamFake(),
}: AppClientFakes) {
  return {
    deviceData: new DeviceDataFake(),
    tabLock: new TabLockClient(),
    pageReturn: new PageReturnClient(),
    syncApis: createSyncApisFake(),
    changeStream,
    deviceTimeZone,
    clock,
    clipboard,
    screenWakeLock,
    ids,
    themeChoice,
  };
}
