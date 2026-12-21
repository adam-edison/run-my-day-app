import type { Task, TaskStatus } from '@run-my-day/core/task';

export function toOneStepTask(id: string, title: string, status: TaskStatus): Task {
  return {
    id,
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    status,
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    title,
    groups: [],
    steps: [
      {
        id: `${id}-step`,
        title,
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ],
  };
}
