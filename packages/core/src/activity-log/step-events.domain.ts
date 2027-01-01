import type { StepMusicValue } from '../run-music/music-setting.domain';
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
      runsInBackground?: boolean;
      music?: StepMusicValue;
    };

export type PresentStepState = Extract<StepState, { type: 'present' }>;

export interface StepChange {
  stepId: string;
  before: StepState;
  after: StepState;
}

export interface StepEventFields {
  itemId: string;
  occurredAt: string;
}
