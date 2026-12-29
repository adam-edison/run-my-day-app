import { fromCallback } from 'xstate';

import type { RunStoreInterface, SavedRun } from './routine-run.domain';
import type { RunListEvent } from './run-list.domain';
import { toRunWithSource } from './saved-run.helpers';

export function createSavedRunsRead(runStore: RunStoreInterface) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const runs = attemptRead(() => readRunsWithSource(runStore));
    const background = attemptRead(() => runStore.readBackgroundTasks());
    const answer = Promise.all([runs, background]);
    void answer.then(([savedRuns, tasks]) =>
      sendBack({ type: 'runsRead', runs: savedRuns, background: tasks })
    );
  });
}

async function readRunsWithSource(runStore: RunStoreInterface): Promise<SavedRun[]> {
  const runs = await runStore.readRuns();
  return runs.map(toRunWithSource);
}

async function attemptRead<Item>(read: () => Promise<Item[]>): Promise<Item[]> {
  try {
    return await read();
  } catch {
    return [];
  }
}
