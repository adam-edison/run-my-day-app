import type { EventTime } from '../block-run/block-schedule.domain';
import type { SavedRoutine } from '../routine/routine.domain';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import type { RoutineRunState } from '../routine-run/routine-run.domain';
import type { RunStep } from '../routine-run/run-step.domain';
import type {
  AnnouncementMusicSettings,
  ChosenAnnouncementMusic,
} from '../run-music/announcement-music.domain';
import type { AddedSound, StartSoundSettings } from '../task/start-sound.domain';

export type AnnouncedRun = Pick<
  RoutineRunState,
  | 'phase'
  | 'runId'
  | 'name'
  | 'announcesStart'
  | 'announcesEnd'
  | 'announcementMusic'
  | 'loweredMusicPercent'
  | 'rewindsMusic'
  | 'steps'
  | 'currentIndex'
  | 'currentStartedAt'
  | 'currentEndsAt'
  | 'viewEndsAt'
  | 'pausedAt'
  | 'pauseSeconds'
  | 'openTaskIds'
  | 'completedInnerRuns'
  | 'background'
  | 'blockEndsAt'
  | 'blockAnnouncements'
  | 'isBlockRepeating'
  | 'nextBlock'
> & { silentEndTimes?: number[] };

export type FollowedPlace = Pick<
  AnnouncedRun,
  'currentIndex' | 'currentStartedAt' | 'pausedAt' | 'pauseSeconds'
>;

export interface FollowedRuns {
  isElsewhere: boolean;
  runs: { runId: string; isContinued: boolean; state: AnnouncedRun }[];
  background: BackgroundTask[];
  sleeps: EventTime[];
  dayAnnouncements: DueAnnouncement[];
}

export interface DueAnnouncement extends StartSoundSettings, AnnouncementMusicSettings {
  key: string;
  text: string;
  dueAt: number;
}

export type AnnouncementKind =
  'blockEnd' | 'blockStart' | 'overbooked' | 'end' | 'start' | 'resuming' | 'step' | 'blockWarning';

export interface PlannedAnnouncement extends DueAnnouncement {
  kind: AnnouncementKind;
}

export interface StepMoment {
  index: number;
  dueAt: number;
  endedIndex: number | null;
}

export interface PlayOrder {
  steps: RunStep[];
  moments: StepMoment[];
  openTaskIds: string[];
}

export type PlayableSound =
  { type: 'speech'; text: string } | { type: 'default'; text: string } | AddedSound;

export interface LengthOfSound {
  sound: PlayableSound;
  milliseconds: number;
}

export interface TimedSound {
  sound: PlayableSound;
  startsAt: number;
  endsAt: number;
}

export interface AnnouncementPlay {
  startsAt: number;
  endsAt: number;
  sounds: TimedSound[];
}

export interface QueuedAnnouncement extends DueAnnouncement {
  playsFrom: number;
  play: AnnouncementPlay | null;
  heardMilliseconds?: number;
}

export interface QueuePause extends PauseSpan {
  stepIndex: number;
}

export interface PauseSpan {
  startedAt: number;
  heldFrom: number;
  endsAt: number;
}

export interface AnnouncementQueue {
  openedAt: number;
  pause: QueuePause | null;
  pastPauses: PauseSpan[];
  announcements: QueuedAnnouncement[];
}

export interface AnnouncementSounds {
  speechMilliseconds: ReadonlyMap<string, number>;
  defaultSoundMilliseconds: number;
  fileMilliseconds?: ReadonlyMap<string, number>;
  canVibrate?: boolean;
}

export interface AnnouncementMoment {
  now: number;
  leadMilliseconds?: number;
  sounds: AnnouncementSounds;
}

export type RunQueues = ReadonlyMap<string, AnnouncementQueue>;

export interface Voice extends ChosenAnnouncementMusic {
  key: string;
  startsAt: number;
  endsAt: number;
  heardMilliseconds: number;
}

export interface VoiceMoment {
  voice: Voice | null;
  changesAt: number | null;
}

export interface PlannedSound extends TimedSound {
  key: string;
  listKey: string;
}

export interface SpeechTextSources {
  run: AnnouncedRun;
  pausedRuns: AnnouncedRun[];
  dayTexts: string[];
  runnableTexts: string[];
}

export interface RunnableItems {
  routines: SavedRoutine[];
  textsByTask: ReadonlyMap<string, string[]>;
}

export interface RunnableTextSources {
  routinesById: ReadonlyMap<string, SavedRoutine>;
  textsByTask: ReadonlyMap<string, string[]>;
}
