import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine } from '../routine/routine.domain';
import { completeAllSteps, isStepEnded, restartRecurringTask } from '../task/task-progress.helpers';
import type { Task, TaskStatus } from '../task/task.domain';
import type { RunStep } from './routine-run.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function toRunSteps(routine: Routine, history: DayAndTimeHistory, now: string): RunStep[] {
  const tasksAfterRun = new Map<string, Task>();
  const entryTasks = toEntryTasks(routine);
  return entryTasks.flatMap(entryTask => {
    const task = tasksAfterRun.get(entryTask.id) ?? entryTask;

    if (!isTaskPlaying(task, history, now)) {
      return [];
    }

    const completed = toCompletedTask(task, history, now);
    tasksAfterRun.set(task.id, completed);
    return toOpenRunSteps(task);
  });
}

function toStepRunSeconds(
  step: Pick<Task['steps'][number], 'estimateSeconds' | 'timeSpentSeconds'>
): number {
  const remaining = step.estimateSeconds - (step.timeSpentSeconds ?? 0);
  return Math.max(0, remaining);
}

function toEntryTasks(routine: Routine): Task[] {
  return routine.entries.flatMap(entry => {
    if ('task' in entry) {
      return [entry.task];
    }

    return entry.routine.isArchived ? [] : toEntryTasks(entry.routine);
  });
}

function toOpenRunSteps(task: Task): RunStep[] {
  return task.steps
    .filter(step => !isStepEnded(step))
    .map(step => ({
      taskId: task.id,
      taskTitle: task.title,
      stepId: step.id,
      stepTitle: step.title,
      estimateSeconds: toStepRunSeconds(step),
      totalEstimateSeconds: step.estimateSeconds,
      timeSpentSeconds: step.timeSpentSeconds ?? 0,
      waitForDone: step.waitForDone,
    }));
}

function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps);
  const done = { ...task, steps, status: 'done' as const };
  return restartRecurringTask(done, { history, now });
}

function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  if (!runnableStatuses.has(task.status)) {
    return false;
  }

  if (task.due === null) {
    return true;
  }

  const today = toUserDate(history, now);
  return Temporal.PlainDate.compare(task.due.date, today) <= 0;
}
