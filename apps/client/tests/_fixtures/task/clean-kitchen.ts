import type { Step, Task } from '@run-my-day/core/task';

export function toCleanKitchen({
  dishes,
  counters,
  ...changes
}: Partial<Task> & { dishes: 'ready' | 'done'; counters: 'ready' | 'done' }): Task {
  return {
    id: 'a',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    status: 'ready',
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    title: 'Clean kitchen',
    groups: [],
    steps: [
      toStep('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', 'Dishes', dishes),
      toStep('8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', 'Counters', counters),
    ],
    ...changes,
  };
}

function toStep(id: string, title: string, status: 'ready' | 'done'): Step {
  const isDone = status === 'done';
  return {
    id,
    title,
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status,
    timeSpentSeconds: isDone ? 720 : null,
    finishedRounds: isDone ? 1 : 0,
    finishedLoops: 0,
  };
}
