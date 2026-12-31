import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import type { StepTreeItem } from '../task/step-group.domain';
import { toNextLoop } from '../task/step-loops.helpers';
import { toStepTree } from '../task/step-tree.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import type { Step, StepGroup, Task, TaskStatus } from '../task/task.domain';
import type { RunGroup, RunStep } from './run-step.domain';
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
  const { date } = toDueHere(task.due, { history, now });
  return Temporal.PlainDate.compare(date, today) <= 0;
}

export function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
  return restartRecurringTask(done, { history, now });
}

export function toOpenRunSteps(played: PlayedTask): RunStep[] {
  const { groups, steps } = played.task;
  const openSteps = steps.filter(step => step.status !== 'done');
  return toStepTree(groups, openSteps).flatMap(item => toItemRunSteps(item, played, []));
}

function toItemRunSteps(
  item: StepTreeItem<StepGroup, Step>,
  played: PlayedTask,
  outerGroups: RunGroup[]
): RunStep[] {
  if (item.type === 'step') {
    return toLoopRunSteps(item.step, played, outerGroups);
  }

  if (!hasSteps(item)) {
    return [];
  }

  const { id, name, loopCount: roundCount } = item.group;
  const { steps, groups } = played.task;
  const estimateSeconds = toGroupEstimateSeconds(steps, groups, item.group);
  const rounds = Array.from({ length: roundCount }, (_, index) => index + 1);
  return rounds.flatMap(roundNumber => {
    const runGroups = [...outerGroups, { id, name, roundNumber, roundCount, estimateSeconds }];
    return item.items.flatMap(inner => toItemRunSteps(inner, played, runGroups));
  });
}

function toLoopRunSteps(
  step: Step,
  { task, entryKey, routines }: PlayedTask,
  groups: RunGroup[]
): RunStep[] {
  return toLoopsOfRound(step, groups).map((loop, index) => ({
    entryKey,
    routines,
    taskId: task.id,
    taskTitle: task.title,
    completionCount: task.completionCount,
    stepId: step.id,
    stepTitle: step.title,
    estimateSeconds: step.estimateSeconds,
    elapsedSeconds: index === 0 && isNextRound(step, groups) ? (step.elapsedSeconds ?? 0) : 0,
    waitForDone: step.waitForDone,
    runsInBackground: step.runsInBackground,
    loopNumber: loop + 1,
    loopCount: step.loopCount,
    groups,
  }));
}

function toLoopsOfRound(step: Step, groups: RunGroup[]): number[] {
  const { round, nextRound, nextLoop } = toRoundPlace(step, groups);

  if (round < nextRound) {
    return [];
  }

  const firstLoop = round === nextRound ? nextLoop : 0;
  return Array.from({ length: step.loopCount - firstLoop }, (_, index) => firstLoop + index);
}

function isNextRound(step: Step, groups: RunGroup[]): boolean {
  const { round, nextRound } = toRoundPlace(step, groups);
  return round === nextRound;
}

function toRoundPlace(step: Step, groups: RunGroup[]) {
  const [group, outerGroup] = [...groups].reverse();
  const roundCount = group?.roundCount ?? 1;
  const next = toNextLoop(step, roundCount);
  const outerRound = (outerGroup?.roundNumber ?? 1) - 1;
  return {
    round: outerRound * roundCount + (group?.roundNumber ?? 1) - 1,
    nextRound: next.outerRound * roundCount + next.round,
    nextLoop: next.loop,
  };
}

function hasSteps(item: StepTreeItem<StepGroup, Step>): boolean {
  return item.type === 'step' || item.items.some(hasSteps);
}
