import { z } from 'zod';

import { type SavedRun, savedRunSchema } from '../routine-run/saved-run.domain';

export const runningDeviceSchema = z.strictObject({
  deviceId: z.uuid(),
  takenAt: z.int().nonnegative(),
  savedAt: z.int().nonnegative(),
  runs: z.array(savedRunSchema),
});

export type RunningDevice = z.infer<typeof runningDeviceSchema>;

export interface DeviceRuns {
  runs: SavedRun[];
  elsewhere: RunningDevice | null;
}

export interface RunningDeviceJoin {
  stored: RunningDevice | null;
  sent: RunningDevice;
  endedRunIds: string[];
}

export interface FollowingDevice extends Omit<RunningDevice, 'runs'>, DeviceRuns {}

export interface RunningDeviceRead {
  device: FollowingDevice;
  server: RunningDevice | null;
}

export type RunProgress = Pick<
  SavedRun,
  'stepRuns' | 'currentStartedAt' | 'pausedAt' | 'pausedMilliseconds'
>;

export interface RunStop {
  startedAt: number;
  endedAt: number;
}
