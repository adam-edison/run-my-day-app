import type { Task } from '@run-my-day/core/task';

export function toListedTask(id: string, title: string, fields: Partial<Task> = {}): Task {
  return {
    id,
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    status: 'inbox',
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    title,
    steps: [
      {
        id: `${id}-step`,
        title,
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ],
    ...fields,
  };
}
