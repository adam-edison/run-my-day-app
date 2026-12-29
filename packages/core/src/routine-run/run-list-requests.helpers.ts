import { fromCallback } from 'xstate';

import type { BackgroundTask } from './background-task.domain';
import type { RunStoreInterface, SavedRun } from './routine-run.domain';
import type { RunListEvent } from './run-list.domain';
import { toCurrentBackgroundTask, toCurrentRun } from './saved-run.helpers';

export function createSavedRunsRead(runStore: RunStoreInterface) {
  return fromCallback<RunListEvent>(({ sendBack }) => {
    const runs = attemptRead(() => readCurrentRuns(runStore));
    const background = attemptRead(() => readCurrentBackgroundTasks(runStore));
    const answer = Promise.all([runs, background]);
    void answer.then(([savedRuns, tasks]) =>
      sendBack({ type: 'runsRead', runs: savedRuns, background: tasks })
    );
  });
}

async function readCurrentRuns(runStore: RunStoreInterface): Promise<SavedRun[]> {
  const runs = await runStore.readRuns();
  return runs.map(toCurrentRun);
}

async function readCurrentBackgroundTasks(runStore: RunStoreInterface): Promise<BackgroundTask[]> {
  const tasks = await runStore.readBackgroundTasks();
  return tasks.map(toCurrentBackgroundTask);
}

async function attemptRead<Item>(read: () => Promise<Item[]>): Promise<Item[]> {
  try {
    return await read();
  } catch {
    return [];
  }
}
