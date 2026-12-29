import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine } from '../routine/routine.domain';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import { hasProgress, toLoopsLeft, toNextLoop, toRoundCount } from '../task/step-loops.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import type { Step, Task, TaskStatus } from '../task/task.domain';
import type { PlayedTask, RunGroup, RunRoutine, RunStep, StepSave } from './routine-run.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function toRunSteps(routine: Routine, history: DayAndTimeHistory, now: string): RunStep[] {
  return toPlayedTasks(routine, history, now).flatMap(played => {
    const [first, ...later] = toOpenRunSteps(played);
    const announcesResuming = isResumingAnnounced(played.task);
    return first === undefined ? [] : [{ ...first, announcesResuming }, ...later];
  });
}

export function isTaskRunnable({ status }: Pick<Task, 'status'>): boolean {
  return runnableStatuses.has(status);
}

export function toLooplessStepSaves(
  routine: Routine,
  history: DayAndTimeHistory,
  now: string
): StepSave[] {
  return toPlayedTasks(routine, history, now).flatMap(({ task }) => {
    const openSteps = task.steps.filter(step => step.status !== 'done');
    const loopless = openSteps.filter(step => !hasLoopsLeft(task, step));
    const isNothingLeft = loopless.length === openSteps.length;
    return loopless.map((step, index) => ({
      request: {
        id: task.id,
        stepId: step.id,
        timeSpentSeconds: null,
        run: {
          completionCount: task.completionCount,
          roundCount: readRoundCount(task, step),
          loopCount: step.loopCount,
          isLastOfStep: true,
          isLastOfTask: isNothingLeft && index === loopless.length - 1,
        },
      },
      stepTitle: step.title,
    }));
  });
}

function toPlayedTasks(routine: Routine, history: DayAndTimeHistory, now: string): PlayedTask[] {
  const tasksAfterRun = new Map<string, Task>();
  return toEntryTasks(routine, []).flatMap((entry, index) => {
    const task = tasksAfterRun.get(entry.task.id) ?? entry.task;

    if (!isTaskPlaying(task, history, now)) {
      return [];
    }

    const completed = toCompletedTask(task, history, now);
    tasksAfterRun.set(task.id, completed);
    return [{ ...entry, task, entryKey: `${index}:${task.id}` }];
  });
}

function toEntryTasks(
  routine: Routine,
  routines: RunRoutine[]
): Pick<PlayedTask, 'task' | 'routines'>[] {
  return routine.entries.flatMap((entry, index) => {
    if ('task' in entry) {
      return [{ task: entry.task, routines }];
    }

    const { id: routineId, name, isArchived, announcesStart, announcesEnd } = entry.routine;
    const key = `${index}:${routineId}`;
    const inner = { key, name, routineId, announcesStart, announcesEnd };
    return isArchived ? [] : toEntryTasks(entry.routine, [...routines, inner]);
  });
}

function toOpenRunSteps({ task, entryKey, routines }: PlayedTask): RunStep[] {
  const itemIds = task.steps.map(step => step.groupId ?? step.id);
  const groupIds = [...new Set(itemIds)];
  return groupIds.flatMap(groupId => {
    const steps = task.steps.filter(step => (step.groupId ?? step.id) === groupId);
    const openSteps = steps.filter(step => step.status !== 'done');
    const [first] = steps;
    const roundCount = first === undefined ? 1 : readRoundCount(task, first);
    const rounds = Array.from({ length: roundCount }, (_, index) => index);
    return rounds.flatMap(round =>
      openSteps.flatMap(step => {
        const [group = null] = toRunGroups(task, step, round);
        const loops = toLoopsOfRound(step, round);
        return loops.map(loop => ({
          entryKey,
          routines,
          taskId: task.id,
          taskTitle: task.title,
          completionCount: task.completionCount,
          stepId: step.id,
          stepTitle: step.title,
          estimateSeconds: step.estimateSeconds,
          waitForDone: step.waitForDone,
          loopNumber: loop + 1,
          loopCount: step.loopCount,
          group,
          announcesStart: step.announcesStart,
        }));
      })
    );
  });
}

function isResumingAnnounced({ steps, announcesResuming }: Task): boolean {
  return isAnnouncementOn(announcesResuming) && steps.some(hasProgress);
}

function toLoopsOfRound(step: Step, round: number): number[] {
  const next = toNextLoop(step);

  if (round < next.round) {
    return [];
  }

  const firstLoop = round === next.round ? next.loop : 0;
  return Array.from({ length: step.loopCount - firstLoop }, (_, index) => firstLoop + index);
}

function toRunGroups(task: Task, step: Step, round: number): RunGroup[] {
  const groups = task.groups.filter(group => group.id === step.groupId);
  return groups.map(group => ({
    id: group.id,
    name: group.name,
    roundNumber: round + 1,
    roundCount: group.loopCount,
    estimateSeconds: toGroupEstimateSeconds(task.steps, group),
  }));
}

function hasLoopsLeft(task: Task, step: Step): boolean {
  const roundCount = readRoundCount(task, step);
  return toLoopsLeft(step, roundCount) > 0;
}

function readRoundCount(task: Task, step: Step): number {
  return toRoundCount(step.groupId, task.groups);
}

function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
  return restartRecurringTask(done, { history, now });
}

function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  if (!isTaskRunnable(task)) {
    return false;
  }

  if (task.due === null) {
    return true;
  }

  const today = toUserDate(history, now);
  return Temporal.PlainDate.compare(task.due.date, today) <= 0;
}
