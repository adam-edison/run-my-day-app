import type { SavedRun } from '@run-my-day/core/routine-run';

export function toSavedRun(runId: string, routineName: string, startedAt: string): SavedRun {
  const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';
  const startedAtMilliseconds = Date.parse(startedAt);
  return {
    runId,
    source: { type: 'routine', id: routineId },
    name: routineName,
    timeZone: 'America/New_York',
    steps: [
      {
        entryKey: 'first-entry',
        routines: [{ key: routineId, name: routineName, routineId, runId }],
        taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        taskTitle: 'First task',
        completionCount: 0,
        stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        stepTitle: 'First step',
        estimateSeconds: 1800,
        waitForDone: false,
        loopNumber: 1,
        loopCount: 1,
        group: null,
      },
    ],
    currentIndex: 0,
    currentStartedAt: startedAtMilliseconds,
    pausedAt: null,
    pauseSeconds: null,
    pausedMilliseconds: 0,
    extendedMilliseconds: 0,
    runStartedAt: startedAt,
    stepRuns: [],
    pauseChanges: [],
    extensions: [],
    skippedIndexes: [],
    innerRuns: [],
    innerRunRecords: [],
    saves: [],
    savedAt: startedAtMilliseconds,
  };
}
