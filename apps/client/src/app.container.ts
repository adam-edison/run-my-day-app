import { ServerConnectionClient } from './server-connection/api/server-connection.client';
import { readServerOrigin } from './server-connection/server-origin.config';
import type { AppClients } from './app.domain';
import { AnnouncementPlayerClient } from './announcement/api/announcement-player.client';
import { SoundPickerClient } from './announcement/api/sound-picker.client';
import { SpaceLimitClient } from './announcement/api/space-limit.client';
import { SpeechLibraryClient } from './announcement/api/speech-library.client';
import { VoiceClient } from './announcement/api/voice.client';
import { AppUpdateClient } from './app-update/api/app-update.client';
import { ContractVersionCheckClient } from './app-update/api/contract-version-check.client';
import { AuthenticationClient } from './authentication/api/authentication.client';
import { AuthenticationEffectsClient } from './authentication/api/authentication-effects.client';
import { BetterAuthClient } from './authentication/api/better-auth.client';
import { KeptInputClient } from './authentication/api/kept-input.client';
import { PasswordStrengthClient } from './authentication/api/password-strength.client';
import { SessionStateClient } from './authentication/api/session-state.client';
import { SignInReloadClient } from './authentication/api/sign-in-reload.client';
import { SignUpRulesApiClient } from './authentication/api/sign-up-rules-api.client';
import { RememberedSessionStateClient } from './authentication/api/remembered-session-state.client';
import { RememberedSignInClient } from './authentication/api/remembered-sign-in.client';
import { AuthorizationPageClient } from './calendar/api/authorization-page.client';
import { CalendarApiClient } from './calendar/api/calendar-api.client';
import { ClockClient } from './clock/api/clock.client';
import { ConnectionEventsClient } from './connection/api/connection-events.client';
import { DeviceCalendarClient } from './device-data/api/device-calendar.client';
import { DeviceDataClient } from './device-data/api/device-data.client';
import { DeviceDayAndTimeClient } from './device-data/api/device-day-and-time.client';
import { DeviceAnnouncementSettingsClient } from './device-data/api/device-announcement-settings.client';
import { DeviceAnnouncementVolumeClient } from './device-data/api/device-announcement-volume.client';
import { DeviceDefaultSoundClient } from './device-data/api/device-default-sound.client';
import { DeviceLabelClient } from './device-data/api/device-label.client';
import { DeviceLoaderClient } from './device-data/api/device-loader.client';
import { DeviceBlockClient } from './device-data/api/device-block.client';
import { DeviceOwnSoundClient } from './device-data/api/device-own-sound.client';
import { DevicePlaylistClient } from './device-data/api/device-playlist.client';
import { DeviceRoutineClient } from './device-data/api/device-routine.client';
import { DeviceRunClient } from './device-data/api/device-run.client';
import { DeviceTaskClient } from './device-data/api/device-task.client';
import { DeviceSpeechTextClient } from './device-data/api/device-speech-text.client';
import { DeviceTaskListClient } from './device-data/api/device-task-list.client';
import { DeviceTaskViewClient } from './device-data/api/device-task-view.client';
import { DeviceTrackPlayClient } from './device-data/api/device-track-play.client';
import { DeviceUserClient } from './device-data/api/device-user.client';
import { createDeviceServerApis } from './device-data/device-server-apis';
import { readAppVersion } from './device-data/app-version.config';
import { PageReturnClient } from './device-data/api/page-return.client';
import { ScreenPaintClient } from './device-data/api/screen-paint.client';
import { SyncOutboxClient } from './device-data/api/sync-outbox.client';
import { ChangeStreamClient } from './device-data/api/change-stream.client';
import { SyncServerClient } from './device-data/api/sync-server.client';
import { TabLockClient } from './device-data/api/tab-lock.client';
import { DeviceTimeZoneClient } from './day-and-time/api/device-time-zone.client';
import { HealthApiClient } from './health/api/health-api.client';
import { HistoryApiClient } from './history/api/history-api.client';
import { IdClient } from './id/api/id.client';
import { MusicCatalogClient } from './music-library/api/music-catalog.client';
import { MusicFolderAccessClient } from './music-library/api/music-folder-access.client';
import { MusicTagsClient } from './music-library/api/music-tags.client';
import { TracksPerPageClient } from './music-library/api/tracks-per-page.client';
import { MusicSoundClient } from './music-player/api/music-sound.client';
import { MusicStoreClient } from './music-player/api/music-store.client';
import { StepTrackClient } from './own-sound/api/step-track.client';
import { ClipboardClient } from './clipboard/api/clipboard.client';
import { ScreenWakeLockClient } from './screen-wake-lock/api/screen-wake-lock.client';
import { CopiedStepsClient } from './task/api/copied-steps.client';
import { TaskCommentApiClient } from './task-comment/api/task-comment-api.client';
import { ImagePickerClient } from './task-image/api/image-picker.client';
import { SoundStreamClient } from './sound-stream/api/sound-stream.client';
import { TaskImageApiClient } from './task-image/api/task-image-api.client';
import { ThemeChoiceClient } from './theme/api/theme-choice.client';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export function createAppClients(): AppClients {
  const serverOrigin = readServerOrigin();
  const contractVersionCheck = new ContractVersionCheckClient();
  const ids = new IdClient();
  const serverConnection = new ServerConnectionClient({
    serverOrigin,
    clientId: ids.createId(),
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

  const clock = new ClockClient();
  const serverApis = createDeviceServerApis(serverConnection);
  const deviceTimeZone = new DeviceTimeZoneClient();
  const momentSource = { clock, deviceTimeZone };
  const deviceData = new DeviceDataClient(new DeviceUserClient(), readAppVersion(), momentSource);
  const syncServer = new SyncServerClient({ deviceData, serverApis, clock });
  const deviceLoader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());
  const deviceRun = new DeviceRunClient({ deviceLoader, ids, clock });
  const speechLibrary = new SpeechLibraryClient();
  const defaultSoundApi = new DeviceDefaultSoundClient({ deviceData, deviceLoader, ids });
  const ownSoundApi = new DeviceOwnSoundClient({ deviceData, deviceLoader, ids, clock });
  const musicFolderAccess = new MusicFolderAccessClient();
  const musicCatalog = new MusicCatalogClient({ deviceData });
  const stepTracks = new StepTrackClient({ musicCatalog, musicFolderAccess });
  const musicStore = new MusicStoreClient({ deviceData });
  const soundStream = new SoundStreamClient();
  const musicSound = new MusicSoundClient({ musicFiles: musicFolderAccess, soundStream });
  const authenticationEffects = new AuthenticationEffectsClient({
    rememberedSignIn,
    signInReload,
    keptInput,
    musicStore,
  });

  return {
    taskApi: new DeviceTaskClient({ deviceLoader, ids, clock }),
    taskListApi: new DeviceTaskListClient({ deviceLoader, clock, deviceTimeZone }),
    speechTextApi: new DeviceSpeechTextClient({ deviceLoader, clock, deviceTimeZone }),
    copiedSteps: new CopiedStepsClient(),
    taskViewApi: new DeviceTaskViewClient({ deviceLoader, ids, clock }),
    routineApi: new DeviceRoutineClient({ deviceLoader, ids, clock }),
    labelApi: new DeviceLabelClient({ deviceLoader, ids, clock }),
    playlistApi: new DevicePlaylistClient({ deviceLoader, ids, clock }),
    blockApi: new DeviceBlockClient({ deviceLoader, ids, clock }),
    taskCommentApi: new TaskCommentApiClient({ serverConnection }),
    taskImageApi: new TaskImageApiClient({ serverConnection }),
    imagePicker: new ImagePickerClient(),
    historyApi: new HistoryApiClient({ serverConnection }),
    runLogApi: deviceRun,
    runStore: deviceRun,
    healthApi: new HealthApiClient({ serverConnection }),
    signUpRulesApi: new SignUpRulesApiClient({ serverConnection }),
    connectionEvents: new ConnectionEventsClient(),
    dayAndTimeApi: new DeviceDayAndTimeClient({
      deviceData,
      deviceLoader,
      serverApi: serverApis.dayAndTimeApi,
    }),
    calendarApi: new DeviceCalendarClient({
      deviceData,
      serverApi: new CalendarApiClient({ serverConnection }),
    }),
    authorizationPage: new AuthorizationPageClient(),
    musicCatalog,
    trackPlays: new DeviceTrackPlayClient({ deviceLoader, ids, clock }),
    musicFolderAccess,
    musicSound,
    musicStore,
    deviceTimeZone,
    deviceData,
    tabLock: new TabLockClient(),
    pageReturn: new PageReturnClient(),
    syncApis: { outbox: new SyncOutboxClient(deviceData), syncServer },
    changeStream: new ChangeStreamClient({ serverConnection }),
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
    spaceLimit: new SpaceLimitClient(),
    voice: new VoiceClient(),
    speechLibrary,
    announcementPlayer: new AnnouncementPlayerClient({
      speechLibrary,
      ownSounds: defaultSoundApi,
      soundFiles: ownSoundApi,
      trackSounds: stepTracks,
      clock,
      soundStream,
      musicSound,
    }),
    announcementSettingsApi: new DeviceAnnouncementSettingsClient({ deviceLoader, ids }),
    defaultSoundApi,
    announcementVolumeApi: new DeviceAnnouncementVolumeClient({ deviceData, deviceLoader }),
    ownSoundApi,
    stepTracks,
    soundPicker: new SoundPickerClient({ musicTags: new MusicTagsClient() }),
  };
}
