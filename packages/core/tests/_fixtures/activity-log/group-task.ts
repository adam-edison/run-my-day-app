import type { Task } from '../../../src/task/task.domain';

export function toTask(groups: Task['groups']): Task {
  return {
    id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
    createdAt: '2026-03-01T00:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    title: 'Tabata',
    status: 'ready',
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    groups,
    steps: [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        waitForDone: false,
        groupId: groups[0]?.id ?? null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ],
  };
}
