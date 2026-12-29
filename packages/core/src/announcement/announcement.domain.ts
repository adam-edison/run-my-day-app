import type { Routine } from '../routine/routine.domain';
import type { RoutineRunState } from '../routine-run/routine-run.domain';
import type { Task } from '../task/task.domain';

export type AnnouncedRun = Pick<
  RoutineRunState,
  | 'phase'
  | 'routineName'
  | 'announcesStart'
  | 'announcesEnd'
  | 'steps'
  | 'currentIndex'
  | 'currentStartedAt'
  | 'currentEndsAt'
  | 'pausedAt'
  | 'pauseSeconds'
>;

export interface Announcement {
  key: string;
  text: string;
}

export interface DueAnnouncement extends Announcement {
  dueAt: number;
}

export interface StepMoment {
  index: number;
  dueAt: number;
}

export interface AnnouncementPlay {
  sound: 'speech' | 'default';
  startsAt: number;
  endsAt: number;
}

export interface QueuedAnnouncement extends DueAnnouncement {
  play: AnnouncementPlay | null;
}

export interface QueuePause {
  stepIndex: number;
  startedAt: number;
  endsAt: number;
}

export interface AnnouncementQueue {
  openedAt: number;
  pause: QueuePause | null;
  announcements: QueuedAnnouncement[];
}

export interface AnnouncementSounds {
  speechMilliseconds: ReadonlyMap<string, number>;
  defaultSoundMilliseconds: number;
}

export interface AnnouncementMoment {
  now: number;
  sounds: AnnouncementSounds;
}

export type RunQueues = ReadonlyMap<string, AnnouncementQueue>;

export interface PlannedSound extends AnnouncementPlay {
  key: string;
  text: string;
}

export interface SpeechSources {
  run: AnnouncedRun;
  routines: Routine[];
  tasks: Task[];
}
