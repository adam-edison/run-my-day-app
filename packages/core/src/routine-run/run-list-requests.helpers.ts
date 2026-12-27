import { fromCallback } from 'xstate';

import type { RunStoreInterface, SavedRun } from './routine-run.domain';
import type { RunListEvent } from './run-list.domain';

export function createSavedRunsRead(runStore: RunStoreInterface) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const answer = attemptRunsRead(runStore);
    void answer.then(runs => sendBack({ type: 'runsRead', runs }));
  });
}

async function attemptRunsRead(runStore: RunStoreInterface): Promise<SavedRun[]> {
  try {
    return await runStore.readRuns();
  } catch {
    return [];
  }
}
