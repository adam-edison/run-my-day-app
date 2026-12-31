import type { BackgroundTask, EventMemory, SavedRun } from '@run-my-day/core/routine-run';
import type { DeviceRuns, JoinedDeviceRuns, RunningDevice } from '@run-my-day/core/running-device';

import type { deviceRunItem } from './device-data.schema';

export type RunItemRow = typeof deviceRunItem.$inferSelect;

export type ItemPlace = Pick<RunItemRow, 'list' | 'position'>;

export interface RunsSave {
  changeId: string;
  now: number;
}

export interface FollowedRuns extends JoinedDeviceRuns {
  isSaved: boolean;
}

export interface DeviceRunStoreInterface {
  readRuns(): DeviceRuns;
  readRunningDevice(): RunningDevice;
  saveRun(run: SavedRun, save: RunsSave): void;
  removeRun(runId: string, save: RunsSave): void;
  saveBackgroundTasks(tasks: BackgroundTask[], save: RunsSave): void;
  saveEventMemory(memory: EventMemory, save: RunsSave): void;
  takeRuns(save: RunsSave): void;
  followServer(server: RunningDevice | null): FollowedRuns;
}
