import { z } from 'zod';

import { type BackgroundTask, backgroundTaskSchema } from '../routine-run/background-task.domain';
import { type SavedRun, savedRunSchema } from '../routine-run/saved-run.domain';
import type { StoredBackgroundTask, StoredRun } from '../routine-run/stored-run.domain';

export const runningDeviceSchema = z.strictObject({
  deviceId: z.uuid(),
  takenAt: z.int().nonnegative(),
  savedAt: z.int().nonnegative(),
  runs: z.array(savedRunSchema),
  background: z.array(backgroundTaskSchema),
});

export type RunningDevice = z.infer<typeof runningDeviceSchema>;

export interface StoredRunningDevice extends Omit<RunningDevice, 'runs' | 'background'> {
  runs: StoredRun[];
  background: StoredBackgroundTask[];
}

export interface DeviceRuns {
  runs: SavedRun[];
  background: BackgroundTask[];
  elsewhere: RunningDevice | null;
}

export interface RunningDeviceJoin {
  stored: RunningDevice | null;
  sent: RunningDevice;
  endedRunIds: string[];
}

export interface FollowingDevice extends Omit<RunningDevice, 'runs' | 'background'>, DeviceRuns {}

export interface RunningDeviceRead {
  device: FollowingDevice;
  server: RunningDevice | null;
}

type DeviceTasks = Omit<RunningDevice, 'takenAt'>;

export interface TasksJoin {
  winner: DeviceTasks;
  other: DeviceTasks;
  runs: SavedRun[];
}

export type RunProgress = Pick<
  SavedRun,
  'stepRuns' | 'currentStartedAt' | 'pausedAt' | 'pausedMilliseconds'
>;

export interface RunStop {
  startedAt: number;
  endedAt: number;
}
