import type { RunningDevice } from '../running-device/running-device.domain';
import type { RunListContext } from './run-list.domain';
import type { SavedRun } from './saved-run.domain';

export type SavedRuns = Pick<RunningDevice, 'runs' | 'background' | 'eventMemory'>;

export interface RestoreMoment extends Pick<RunListContext, 'blockLists' | 'deviceTimeZone'> {
  now: number;
}

export interface RunToRestore extends SavedRun {
  heldFrom?: number | null;
}
