import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine } from '../routine/routine.domain';
import { toDueHere } from '../task/due-zone.helpers';
import type { StepTreeItem } from '../task/step-group.domain';
import type { RoundCounts } from '../task/step-loops.domain';
import { toLoopsLeft, toNextLoop, toRoundCounts } from '../task/step-loops.helpers';
import { toStepTree } from '../task/step-tree.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Step, StepGroup, Task, TaskStatus } from '../task/task.domain';
import type { PlayedTask, RunPlan } from './run-plan.domain';
import type { RunContent } from './run-source.domain';
import type { RunGroup, RunRoutine, RunStep, StepSave } from './saved-run.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function toRunName(content: RunContent): string {
  if (content.type === 'routine') {
    return content.routine.name;
  }

  return content.type === 'task' ? content.task.title : content.step.title;
}

export function toRunPlan(content: RunContent, history: DayAndTimeHistory, now: string): RunPlan {
  if (content.type === 'step') {
    return toOneStepPlan(content.task, content.step.id);
  }

  const playedTasks =
    content.type === 'routine'
      ? toPlayedTasks(content.routine, history, now)
      : toStartedTasks(content.task);
  return {
    steps: playedTasks.flatMap(toOpenRunSteps),
    saves: playedTasks.flatMap(toLooplessStepSaves),
  };
}

export function toPlanWithoutTasks({ steps, saves }: RunPlan, taskIds: string[]): RunPlan {
  return {
    steps: steps.filter(({ taskId }) => !taskIds.includes(taskId)),
    saves: saves.filter(({ request }) => !taskIds.includes(request.id)),
  };
}

function toOneStepPlan(task: Task, stepId: string): RunPlan {
  const started = toStartedTasks(task);
  const steps = started.flatMap(toOpenRunSteps).filter(step => step.stepId === stepId);
  const saves = started.flatMap(toLooplessStepSaves);
  return {
    steps: steps.filter(step => isSameRound(step, steps[0])),
    saves: saves.filter(({ request }) => request.stepId === stepId).map(toSaveOfOneStep),
  };
}

function toSaveOfOneStep({
  request,
  stepTitle,
}: ReturnType<typeof toLooplessStepSaves>[number]): StepSave {
  return { request: { ...request, run: { ...request.run, isLastOfTask: false } }, stepTitle };
}

function toStartedTasks(task: Task): PlayedTask[] {
  return isLockedStatus(task.status) ? [] : [{ task, entryKey: `0:${task.id}`, routines: [] }];
}

function toLooplessStepSaves({ task }: PlayedTask) {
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
        ...toRunRoundCounts(task, step),
        loopCount: step.loopCount,
        isLastOfStep: true,
        isLastOfTask: isNothingLeft && index === loopless.length - 1,
      },
    },
    stepTitle: step.title,
  }));
}

function toRunRoundCounts(task: Task, step: Step): RoundCounts {
  const { roundCount, outerRoundCount } = toRoundCounts(step.groupId, task.groups);
  return outerRoundCount === undefined ? { roundCount } : { roundCount, outerRoundCount };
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

    const { id: routineId, name, isArchived } = entry.routine;
    const inner = { key: `${index}:${routineId}`, name, routineId };
    return isArchived ? [] : toEntryTasks(entry.routine, [...routines, inner]);
  });
}

function toOpenRunSteps(played: PlayedTask): RunStep[] {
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
  return toLoopsOfRound(step, groups).map(loop => ({
    entryKey,
    routines,
    taskId: task.id,
    taskTitle: task.title,
    completionCount: task.completionCount,
    stepId: step.id,
    stepTitle: step.title,
    estimateSeconds: step.estimateSeconds,
    waitForDone: step.waitForDone,
    runsInBackground: step.runsInBackground,
    loopNumber: loop + 1,
    loopCount: step.loopCount,
    groups,
  }));
}

function toLoopsOfRound(step: Step, groups: RunGroup[]): number[] {
  const [group, outerGroup] = [...groups].reverse();
  const roundCount = group?.roundCount ?? 1;
  const next = toNextLoop(step, roundCount);
  const nextRound = next.outerRound * roundCount + next.round;
  const outerRound = (outerGroup?.roundNumber ?? 1) - 1;
  const round = outerRound * roundCount + (group?.roundNumber ?? 1) - 1;

  if (round < nextRound) {
    return [];
  }

  const firstLoop = round === nextRound ? next.loop : 0;
  return Array.from({ length: step.loopCount - firstLoop }, (_, index) => firstLoop + index);
}

function hasSteps(item: StepTreeItem<StepGroup, Step>): boolean {
  return item.type === 'step' || item.items.some(hasSteps);
}

function isSameRound({ groups }: RunStep, first: RunStep | undefined): boolean {
  return groups.every((group, level) => group.roundNumber === first?.groups[level]?.roundNumber);
}

function hasLoopsLeft(task: Task, step: Step): boolean {
  const counts = toRoundCounts(step.groupId, task.groups);
  return toLoopsLeft(step, counts) > 0;
}

function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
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
  const { date } = toDueHere(task.due, { history, now });
  return Temporal.PlainDate.compare(date, today) <= 0;
}
