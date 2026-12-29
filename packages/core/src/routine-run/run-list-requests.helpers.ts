import { fromCallback } from 'xstate';

import { loadBlockLists } from '../block-screen/block-lists.helpers';
import type { BlockScreenApis } from '../block-screen/block-screen.domain';
import { emptyEventMemory } from './event-memory.helpers';
import type { RunStoreInterface, SavedRun } from './routine-run.domain';
import type { RunListEvent } from './run-list.domain';
import { toRunWithSource } from './saved-run.helpers';

export function createSavedRunsRead(runStore: RunStoreInterface) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const runs = attemptRead(() => readRunsWithSource(runStore), []);
    const background = attemptRead(() => runStore.readBackgroundTasks(), []);
    const eventMemory = attemptRead(() => runStore.readEventMemory(), emptyEventMemory);
    const answer = Promise.all([runs, background, eventMemory]);
    void answer.then(([savedRuns, tasks, memory]) =>
      sendBack({ type: 'runsRead', runs: savedRuns, background: tasks, eventMemory: memory })
    );
  });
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

async function readRunsWithSource(runStore: RunStoreInterface): Promise<SavedRun[]> {
  const runs = await runStore.readRuns();
  return runs.map(toRunWithSource);
}

async function attemptRead<Saved>(read: () => Promise<Saved>, fallback: Saved): Promise<Saved> {
  try {
    return await read();
  } catch {
    return fallback;
  }
}
