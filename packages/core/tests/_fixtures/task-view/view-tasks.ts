import { randomUUID } from 'node:crypto';

import type { DayAndTimeHistory } from '../../../src/day-and-time/day-and-time.domain';
import type { Task } from '../../../src/task/task.domain';
import type { TaskViewContext, TaskViewQuery } from '../../../src/task-view/task-view.domain';
import type { PickedTasksInput } from '../../../src/task-view-picker/task-view-picker.domain';

const newYorkHistory: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

export function toViewTask(fields: Partial<Task> & Pick<Task, 'title'>): Task {
  const id = randomUUID();
  const step = {
    id: randomUUID(),
    title: fields.title,
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
  return {
    id,
    createdAt: '2026-12-01T15:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    status: 'ready',
    priority: 'none',
    notes: '',
    groups: [],
    steps: [step],
    due: null,
    repeat: null,
    ...fields,
  };
}

export function toTimedTask(title: string, minutes: number): Task {
  const task = toViewTask({ title });
  return { ...task, steps: task.steps.map(step => ({ ...step, estimateSeconds: minutes * 60 })) };
}

export function toNewYorkContext(now: string, routineTasks: Task[] = []): TaskViewContext {
  const routineTaskIds = routineTasks.map(task => task.id);
  return {
    history: newYorkHistory,
    now,
    routineTaskIds: new Set(routineTaskIds),
    skippedTasks: new Map(),
    labels: [],
  };
}

export function toTitles(tasks: Task[]): string[] {
  return tasks.map(task => task.title);
}

export function toNewYorkPickedInput(
  tasks: Task[],
  view: TaskViewQuery | null,
  now: string
): PickedTasksInput<Task> {
  return {
    tasks,
    view,
    search: '',
    routineTaskIds: [],
    skippedTasks: [],
    labels: [],
    dayAndTimeHistory: [],
    deviceTimeZone: 'America/New_York',
    now,
  };
}
