import { act } from '@testing-library/react-native';
import type { BackgroundTask, SavedRun } from '@run-my-day/core/routine-run';
import type { Task } from '@run-my-day/core/task';

import type { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { toSavedRun } from './saved-run';
import { morningId } from './signed-in-run';

const eventMemory = { blocks: [], toldEventIds: [] };

export const laptopId = 'd1b2c3d4-0000-4000-8000-000000000002';

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';

export function toMorningRun(tasks: Task[], secondsAgo: number): SavedRun {
  const now = Date.now();
  const startedAt = now - secondsAgo * 1000;
  const run = toSavedRun(morningRunId, 'Morning routine');
  const [template] = run.steps;
  const steps = tasks.flatMap(task =>
    task.steps.map(step => ({
      ...template!,
      entryKey: `${task.id} entry`,
      routines: [{ key: morningId, name: 'Morning routine' }],
      taskId: task.id,
      taskTitle: task.title,
      stepId: step.id,
      stepTitle: step.title,
      estimateSeconds: step.estimateSeconds,
    }))
  );
  const runStartedAt = new Date(startedAt).toISOString();
  const times = { currentStartedAt: startedAt, runStartedAt, savedAt: now };
  return { ...run, source: { type: 'routine', id: morningId }, steps, ...times };
}

export function runOnLaptop(
  server: DeviceServerFake,
  runs: SavedRun[],
  background: BackgroundTask[] = []
): void {
  const now = Date.now();
  const times = { takenAt: now, savedAt: now };
  const contents = { runs, background, earlyStepEnds: [], eventMemory };
  server.runningDeviceApi.stored = { deviceId: laptopId, ...times, ...contents };
}

export async function changeRunsOnLaptop(
  server: DeviceServerFake,
  runs: SavedRun[]
): Promise<void> {
  runOnLaptop(server, runs);
  await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'runs' }));
  await act(() => jest.advanceTimersByTimeAsync(2000));
}
