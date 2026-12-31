import { fromCallback } from 'xstate';

import { loadBlockLists } from '../block-screen/block-lists.helpers';
import type { BlockScreenApis } from '../block-screen/block-screen.domain';
import type { DeviceRuns } from '../running-device/running-device.domain';
import { emptyEventMemory } from './event-memory.helpers';
import type { RoutineRunApis, RoutineRunClock, RunStoreInterface } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import type { RunListEvent } from './run-list.domain';

export function createSavedRunsRead({
  runStore,
  blockApis,
}: Pick<RoutineRunApis, 'runStore' | 'blockApis'>) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const controller = new AbortController();
    void attemptRunsRead(() => readRunsToRestore(runStore)).then(async read => {
      const isAnythingLeft = read.runs.length > 0 || read.background.length > 0;
      const listsRead = isAnythingLeft ? await attemptListsRead(blockApis, controller.signal) : [];
      listsRead.forEach(sendBack);
      sendBack({ type: 'runsRead', ...read });
    });
    return () => controller.abort();
  });
}

export function createNewestRunsRead(runStore: RunStoreInterface) {
  return createRunsRead(() => runStore.readNewestRuns());
}

export function takeRuns(runStore: RunStoreInterface, clock: RoutineRunClock): void {
  const now = clock.now();
  const takenAt = now.getTime();
  writeRun(() => runStore.takeRuns(takenAt));
}

export function createBlockListsRead(apis: BlockScreenApis) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const { signal } = controller;
    void attemptListsRead(apis, signal).then(events => {
      const current = signal.aborted ? [] : events;
      current.forEach(sendBack);
    });
    return () => controller.abort();
  });
}

async function attemptListsRead(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<RunListEvent[]> {
  try {
    const lists = await loadBlockLists(apis, signal);
    return [{ type: 'itemsRead', lists }];
  } catch {
    return [];
  }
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
    return { runs: [], background: [], eventMemory: emptyEventMemory, elsewhere: null };
  }
}
