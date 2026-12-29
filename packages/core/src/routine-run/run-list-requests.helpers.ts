import { fromCallback } from 'xstate';

import type { DeviceRuns } from '../running-device/running-device.domain';
import type { RoutineRunClock, RunStoreInterface } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import type { RunListEvent } from './run-list.domain';

export function createSavedRunsRead(runStore: RunStoreInterface) {
  return createRunsRead(() => readRunsToRestore(runStore));
}

export function createNewestRunsRead(runStore: RunStoreInterface) {
  return createRunsRead(() => runStore.readNewestRuns());
}

export function takeRuns(runStore: RunStoreInterface, clock: RoutineRunClock): void {
  const now = clock.now();
  const takenAt = now.getTime();
  writeRun(() => runStore.takeRuns(takenAt));
}

function createRunsRead(readRuns: () => Promise<DeviceRuns>) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const answer = attemptRunsRead(readRuns);
    void answer.then(read => sendBack({ type: 'runsRead', ...read }));
  });
}

async function readRunsToRestore(runStore: RunStoreInterface): Promise<DeviceRuns> {
  const saved = await runStore.readRuns();
  const isAnythingLeft = saved.runs.length > 0 || saved.background.length > 0;
  return isAnythingLeft ? runStore.readNewestRuns() : saved;
}

async function attemptRunsRead(read: () => Promise<DeviceRuns>): Promise<DeviceRuns> {
  try {
    return await read();
  } catch {
    return { runs: [], background: [], elsewhere: null };
  }
}
