import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { BlockApiInterface } from '@run-my-day/core/block';
import type { CalendarApiInterface } from '@run-my-day/core/calendar-screen';
import type { SignUpRulesApiInterface } from '@run-my-day/core/create-account';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { CalendarEventsApiInterface } from '@run-my-day/core/day-timeline';
import type { ChangedTrackListInterface } from '@run-my-day/core/changed-tracks-screen';
import type { TrackCatalogInterface } from '@run-my-day/core/library-screen';
import type { HealthApiInterface } from '@run-my-day/core/health';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';
import type {
  MusicCatalogInterface,
  MusicFolderAccessInterface,
} from '@run-my-day/core/music-library-screen';
import type { MusicStoreInterface, PlayableLibraryInterface } from '@run-my-day/core/music-player';
import type { LabelApiInterface } from '@run-my-day/core/label';
import type { PlaylistApiInterface } from '@run-my-day/core/playlist';
import type { RoutineEditorApiInterface } from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import type { RunLogApiInterface, RunStoreInterface } from '@run-my-day/core/routine-run';
import type { SignInEffects } from '@run-my-day/core/authentication';
import type { VoiceInterface } from '@run-my-day/core/speech-preparation';
import type { SignOutEffects } from '@run-my-day/core/sign-out';
import type { TaskCommentApiInterface } from '@run-my-day/core/task-comment-list';
import type { RunStepApiInterface, TaskEditorApiInterface } from '@run-my-day/core/task-editor';
import type { TaskImageApiInterface } from '@run-my-day/core/task-image';
import type { TaskMenuApiInterface } from '@run-my-day/core/task-menu';
import type { TaskApiInterface, TaskListApiInterface } from '@run-my-day/core/task-screen';
import type { OpenTaskApiInterface } from '@run-my-day/core/task-view-plan';
import type { TaskViewApiInterface } from '@run-my-day/core/task-view-picker';
import type { ChangeStreamInterface, SyncApis } from '@run-my-day/core/sync';
import type { FilePlaysInterface, TrackPlayRecorderInterface } from '@run-my-day/core/track-play';

import type {
  AnnouncementPlayerInterface,
  SpaceLimitClientInterface,
  SpeechLibraryInterface,
  SpeechTextApiInterface,
} from './announcement/announcement.domain';
import type { AnnouncementSettingsApiInterface } from './announcement/announcement-settings.domain';
import type { AnnouncementVolumeApiInterface } from './announcement/announcement-volume.domain';
import type {
  DefaultSoundApiInterface,
  SoundPickerInterface,
} from './announcement/default-sound.domain';
import type {
  KeptInputInterface,
  PasswordStrengthInterface,
  RememberedSignInInterface,
  SessionStateInterface,
} from './authentication/authentication.domain';
import type {
  AppUpdateInterface,
  ContractVersionCheckInterface,
} from './app-update/app-update.domain';
import type { AuthorizationPageInterface } from './calendar/calendar.domain';
import type { ConnectionEventsInterface } from './connection/connection.domain';
import type { ClipboardInterface } from './clipboard/clipboard.domain';
import type { ClockClientInterface } from './clock/clock.domain';
import type { DeviceTimeZoneInterface } from './day-and-time/day-and-time.domain';
import type { DeviceDataInterface } from './device-data/device-data.domain';
import type { PageReturnInterface } from './device-data/page-return.domain';
import type { TabLockInterface } from './device-data/tab-lock.domain';
import type { IdClientInterface } from './id/id.domain';
import type { LeveledSoundInterface } from './music-player/music-player.domain';
import type { ScreenWakeLockInterface } from './screen-wake-lock/screen-wake-lock.domain';
import type { OwnSoundApiInterface } from './own-sound/own-sound.domain';
import type { StepTrackFilesInterface } from './own-sound/step-track.domain';
import type { CopiedStepsInterface } from './task/step.domain';
import type { ImagePickerInterface } from './task-image/task-image.domain';
import type { TracksPerPageInterface } from './music-library/music-library.domain';
import type { ThemeChoiceInterface } from './theme/theme.domain';

export interface AppClients {
  taskApi: TaskApiInterface & TaskEditorApiInterface & RunStepApiInterface & TaskMenuApiInterface;
  taskListApi: TaskListApiInterface & OpenTaskApiInterface;
  copiedSteps: CopiedStepsInterface;
  taskViewApi: TaskViewApiInterface;
  routineApi: RoutineApiInterface & RoutineEditorApiInterface;
  playlistApi: PlaylistApiInterface;
  blockApi: BlockApiInterface;
  labelApi: LabelApiInterface;
  taskCommentApi: TaskCommentApiInterface;
  taskImageApi: TaskImageApiInterface;
  imagePicker: ImagePickerInterface;
  historyApi: HistoryApiInterface;
  runLogApi: RunLogApiInterface;
  runStore: RunStoreInterface;
  healthApi: HealthApiInterface;
  connectionEvents: ConnectionEventsInterface;
  dayAndTimeApi: DayAndTimeApiInterface;
  musicCatalog: MusicCatalogInterface &
    TrackCatalogInterface &
    ChangedTrackListInterface &
    PlayableLibraryInterface;
  trackPlays: TrackPlayRecorderInterface & FilePlaysInterface;
  tracksPerPage: TracksPerPageInterface;
  musicFolderAccess: MusicFolderAccessInterface;
  musicSound: LeveledSoundInterface;
  musicStore: MusicStoreInterface;
  calendarApi: CalendarApiInterface & CalendarEventsApiInterface;
  authorizationPage: AuthorizationPageInterface;
  deviceTimeZone: DeviceTimeZoneInterface;
  deviceData: DeviceDataInterface;
  tabLock: TabLockInterface;
  pageReturn: PageReturnInterface;
  syncApis: SyncApis;
  changeStream: ChangeStreamInterface;
  clipboard: ClipboardInterface;
  clock: ClockClientInterface;
  screenWakeLock: ScreenWakeLockInterface;
  ids: IdClientInterface;
  authentication: AuthenticationInterface;
  signUpRulesApi: SignUpRulesApiInterface;
  authenticationEffects: SignInEffects & SignOutEffects;
  sessionState: SessionStateInterface;
  rememberedSignIn: RememberedSignInInterface;
  keptInput: KeptInputInterface;
  contractVersionCheck: ContractVersionCheckInterface;
  appUpdate: AppUpdateInterface;
  passwordStrength: PasswordStrengthInterface;
  themeChoice: ThemeChoiceInterface;
  spaceLimit: SpaceLimitClientInterface;
  voice: VoiceInterface;
  speechLibrary: SpeechLibraryInterface;
  speechTextApi: SpeechTextApiInterface;
  announcementPlayer: AnnouncementPlayerInterface;
  announcementSettingsApi: AnnouncementSettingsApiInterface;
  defaultSoundApi: DefaultSoundApiInterface;
  announcementVolumeApi: AnnouncementVolumeApiInterface;
  ownSoundApi: OwnSoundApiInterface;
  stepTracks: StepTrackFilesInterface;
  soundPicker: SoundPickerInterface;
}
