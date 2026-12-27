import type { Step, Task } from '@run-my-day/core/task';

import { openDeviceTaskList } from './device-task-list';

export function toDeviceStep(title: string, status: Step['status']): Step {
  return {
    id: title,
    title,
    estimateSeconds: 60,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
}

export function openDeviceRoutine(routineId: string, task: Task, now: string) {
  const routine = {
    id: routineId,
    createdAt: '2026-12-10T10:00:00.000Z',
    name: 'Morning routine',
    isArchived: false,
    lastRunAt: null,
    entries: [{ id: 'first-entry', task }],
  };
  return openDeviceTaskList({ tasks: [task], routines: [routine], now });
}
