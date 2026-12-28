import { fromCallback } from 'xstate';

import type { RunStoreInterface } from './routine-run.domain';
import type { RunListEvent } from './run-list.domain';

export function createSavedRunsRead(runStore: RunStoreInterface) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const runs = attemptRead(() => runStore.readRuns());
    const background = attemptRead(() => runStore.readBackgroundTasks());
    const answer = Promise.all([runs, background]);
    void answer.then(([savedRuns, tasks]) =>
      sendBack({ type: 'runsRead', runs: savedRuns, background: tasks })
    );
  });
}

async function attemptRead<Item>(read: () => Promise<Item[]>): Promise<Item[]> {
  try {
    return await read();
  } catch {
    return [];
  }
}
