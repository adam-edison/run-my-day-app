import type { Routine } from '@run-my-day/core/routine';
import type { EntryContent } from '@run-my-day/core/routine-editor';
import type { Step, Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';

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

export function toHeldView(view: TaskView) {
  return { view: { ...view, tasks: [] } };
}

export function toRoutineWith(id: string, name: string, contents: EntryContent[]): Routine {
  return {
    id,
    createdAt: '2026-12-10T10:00:00.000Z',
    name,
    isArchived: false,
    lastRunAt: null,
    entries: contents.map((content, index) => ({ id: `${id}-entry-${index}`, ...content })),
  };
}

export function openDeviceRoutine(routineId: string, task: Task, now: string) {
  const routine = toRoutineWith(routineId, 'Morning routine', [{ task }]);
  return openDeviceTaskList({ tasks: [task], routines: [routine], now });
}
