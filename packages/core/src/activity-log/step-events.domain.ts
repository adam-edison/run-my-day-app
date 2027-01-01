import type { OwnSound } from '../own-sound/own-sound.domain';
import type { StartSoundName } from '../own-sound/start-sound-name.domain';
import type { NamedPlaylist, StepMusicValue } from '../run-music/music-setting.domain';
import type { Task } from '../task/task.domain';
import type { NewActivityEvent } from './activity-log.domain';

export type StepChangeEvent = Extract<
  NewActivityEvent,
  { itemType: 'step'; eventType: 'added' | 'deleted' | 'edited' }
>;

export type StepEditedChanges = Extract<StepChangeEvent, { eventType: 'edited' }>['changes'];

export type StepState =
  | { type: 'missing' }
  | {
      type: 'present';
      title: string;
      estimateSeconds: number;
      loopCount: number;
      waitForDone: boolean;
      announcesStart: boolean;
      startSounds?: StartSoundName[] | undefined;
      runsInBackground?: boolean;
      music?: StepMusicValue;
    };

export type PresentStepState = Extract<StepState, { type: 'present' }>;

export interface StepSettingNames {
  ownSounds: OwnSound[];
  playlists?: NamedPlaylist[];
}

export interface StepSave extends StepSettingNames {
  before: Task;
  after: Task;
}

export interface StepChange {
  stepId: string;
  before: StepState;
  after: StepState;
}

export interface StepEventFields {
  itemId: string;
  occurredAt: string;
}
