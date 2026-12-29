import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { toNextLoop, toRoundCount } from '../task/step-loops.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import type { Step, Task, TaskStatus } from '../task/task.domain';
import type { RunGroup, RunStep } from './routine-run.domain';
import type { PlayedTask } from './run-plan.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function isTaskRunnable(task: Task): boolean {
  return runnableStatuses.has(task.status);
}

export function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  if (!isTaskRunnable(task)) {
    return false;
  }

  if (task.due === null) {
    return true;
  }

  const today = toUserDate(history, now);
  return Temporal.PlainDate.compare(task.due.date, today) <= 0;
}

export function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
  return restartRecurringTask(done, { history, now });
}

export function toOpenRunSteps({ task, entryKey, routines }: PlayedTask): RunStep[] {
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
        return loops.map((loop, index) => ({
          entryKey,
          routines,
          taskId: task.id,
          taskTitle: task.title,
          completionCount: task.completionCount,
          stepId: step.id,
          stepTitle: step.title,
          estimateSeconds: step.estimateSeconds,
          elapsedSeconds: index === 0 ? toElapsedSeconds(step, round) : 0,
          waitForDone: step.waitForDone,
          runsInBackground: step.runsInBackground,
          loopNumber: loop + 1,
          loopCount: step.loopCount,
          group,
        }));
      })
    );
  });
}

export function readRoundCount(task: Task, step: Step): number {
  return toRoundCount(step.groupId, task.groups);
}

function toLoopsOfRound(step: Step, round: number): number[] {
  const next = toNextLoop(step);

  if (round < next.round) {
    return [];
  }

  const firstLoop = round === next.round ? next.loop : 0;
  return Array.from({ length: step.loopCount - firstLoop }, (_, index) => firstLoop + index);
}

function toElapsedSeconds(step: Step, round: number): number {
  const next = toNextLoop(step);
  return next.round === round ? (step.elapsedSeconds ?? 0) : 0;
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
