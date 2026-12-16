import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine } from '../routine/routine.domain';
import { isStepEnded } from '../task/task-progress.helpers';
import type { Task, TaskStatus } from '../task/task.domain';
import type { RunStep } from './routine-run.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function toRunSteps(routine: Routine, history: DayAndTimeHistory, now: string): RunStep[] {
  const playedTaskIds = new Set<string>();
  const playingTasks = routine.entries
    .map(entry => entry.task)
    .filter(task => {
      const isPlaying = !playedTaskIds.has(task.id) && isTaskPlaying(task, history, now);
      playedTaskIds.add(task.id);
      return isPlaying;
    });
  return playingTasks.flatMap(toOpenRunSteps);
}

function toOpenRunSteps(task: Task): RunStep[] {
  return task.steps
    .filter(step => !isStepEnded(step))
    .map(step => ({
      taskId: task.id,
      taskTitle: task.title,
      stepId: step.id,
      stepTitle: step.title,
      estimateSeconds: step.estimateSeconds,
    }));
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
