import { z } from 'zod';

import { type BackgroundTask, backgroundTaskSchema } from '../routine-run/background-task.domain';
import { type EventMemory, eventMemorySchema } from '../routine-run/event-memory.domain';
import { type SavedRun, savedRunSchema } from '../routine-run/saved-run.domain';
import type { StoredBackgroundTask, StoredRun } from '../routine-run/stored-run.domain';

export const runningDeviceSchema = z.strictObject({
  deviceId: z.uuid(),
  takenAt: z.int().nonnegative(),
  savedAt: z.int().nonnegative(),
  runs: z.array(savedRunSchema),
  background: z.array(backgroundTaskSchema),
  eventMemory: eventMemorySchema,
});

export type RunningDevice = z.infer<typeof runningDeviceSchema>;

export interface StoredRunningDevice extends Omit<RunningDevice, 'runs' | 'background'> {
  runs: StoredRun[];
  background: StoredBackgroundTask[];
}

export interface DeviceRuns {
  runs: SavedRun[];
  background: BackgroundTask[];
  eventMemory: EventMemory;
  elsewhere: RunningDevice | null;
}

export interface RunningDeviceJoin {
  stored: RunningDevice | null;
  sent: RunningDevice;
  endedRunIds: string[];
}

export type DeviceMoment = Pick<RunningDevice, 'deviceId' | 'takenAt' | 'savedAt'>;

export interface FollowingDevice extends DeviceMoment, DeviceRuns {}

export interface RunningDeviceRead {
  device: FollowingDevice;
  server: RunningDevice | null;
}

type DeviceTasks = Omit<RunningDevice, 'takenAt' | 'eventMemory'>;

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
