import { fromCallback } from 'xstate';

import { loadBlockLists, withChangedTasks } from '../block-screen/block-lists.helpers';
import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import type { DeviceRuns } from '../running-device/running-device.domain';
import { emptyEventMemory } from './event-memory.helpers';
import type { RoutineRunClock, RunStoreInterface } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import type { ItemsReadInput, ListsReadApis, RunListEvent } from './run-list.domain';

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

export function createBlockListsRead(apis: ListsReadApis) {
  return fromCallback<RunListEvent, ItemsReadInput>(({ input, sendBack }) => {
    const controller = new AbortController();
    const { signal } = controller;
    void attemptListsRead(apis, input, signal).then(events => {
      const current = signal.aborted ? [] : events;
      current.forEach(sendBack);
    });
    return () => controller.abort();
  });
}

async function attemptListsRead(
  apis: ListsReadApis,
  input: ItemsReadInput,
  signal: AbortSignal
): Promise<RunListEvent[]> {
  try {
    const lists = await readChangedLists(apis, input, signal);
    return [{ type: 'itemsRead', lists }];
  } catch {
    return [];
  }
}

async function readChangedLists(
  { blockApis, taskApi }: ListsReadApis,
  { itemsToRead, lists }: ItemsReadInput,
  signal: AbortSignal
): Promise<BlockScreenLists> {
  if (itemsToRead === 'all' || lists === null) {
    return loadBlockLists(blockApis, signal);
  }

  await waitForNextTurn();
  const reads = itemsToRead.map(id => taskApi.getTask({ id }, signal));
  const loads = await Promise.all(reads);
  const tasks = loads.flatMap(load => (load.type === 'loaded' ? [load.task] : []));
  const areAllLoaded = tasks.length === itemsToRead.length;
  return areAllLoaded ? withChangedTasks(lists, tasks) : loadBlockLists(blockApis, signal);
}

function waitForNextTurn(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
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
