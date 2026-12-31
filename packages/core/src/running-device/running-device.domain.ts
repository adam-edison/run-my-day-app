import { z } from 'zod';

import { type BackgroundTask, backgroundTaskSchema } from '../routine-run/background-task.domain';
import { type EventMemory, eventMemorySchema } from '../routine-run/event-memory.domain';
import { type SavedRun, savedRunSchema } from '../routine-run/saved-run.domain';

const earlyStepEndSchema = z.strictObject({
  taskKey: z.string(),
  stepIndex: z.int().nonnegative(),
  endsAt: z.int(),
});

export const runningDeviceSchema = z.strictObject({
  deviceId: z.uuid(),
  takenAt: z.int().nonnegative(),
  savedAt: z.int().nonnegative(),
  runs: z.array(savedRunSchema),
  background: z.array(backgroundTaskSchema),
  earlyStepEnds: z.array(earlyStepEndSchema).default([]),
  eventMemory: eventMemorySchema,
});

export type RunningDevice = z.infer<typeof runningDeviceSchema>;

export type EarlyStepEnd = z.infer<typeof earlyStepEndSchema>;

export interface BackgroundChange {
  saved: BackgroundTask[];
  tasks: BackgroundTask[];
  known: EarlyStepEnd[];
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

export interface JoinedDeviceRuns extends DeviceRuns, Pick<RunningDevice, 'earlyStepEnds'> {}

export interface FollowingDevice extends DeviceMoment, JoinedDeviceRuns {}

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
