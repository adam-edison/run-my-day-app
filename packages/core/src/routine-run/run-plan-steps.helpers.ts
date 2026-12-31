import type { StepTreeItem } from '../task/step-group.domain';
import type { RoundCounts } from '../task/step-loops.domain';
import { toLoopsLeft, toNextLoop, toRoundCounts } from '../task/step-loops.helpers';
import { toStepTree } from '../task/step-tree.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import type { Step, StepGroup, Task } from '../task/task.domain';
import type { RunGroup, RunStep } from './saved-run.domain';
import type { PlayedTask } from './run-plan.domain';

export function toOpenRunSteps(played: PlayedTask): RunStep[] {
  const { groups, steps } = played.task;
  const openSteps = steps.filter(step => step.status !== 'done');
  return toStepTree(groups, openSteps).flatMap(item => toItemRunSteps(item, played, []));
}

export function toLooplessStepSaves({ task }: PlayedTask) {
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

export function isSameRound({ groups }: RunStep, first: RunStep | undefined): boolean {
  return groups.every((group, level) => group.roundNumber === first?.groups[level]?.roundNumber);
}

function toRunRoundCounts(task: Task, step: Step): RoundCounts {
  const { roundCount, outerRoundCount } = toRoundCounts(step.groupId, task.groups);
  return outerRoundCount === undefined ? { roundCount } : { roundCount, outerRoundCount };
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
    announcesStart: step.announcesStart,
    announcesResuming: task.announcesResuming,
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

function hasLoopsLeft(task: Task, step: Step): boolean {
  const counts = toRoundCounts(step.groupId, task.groups);
  return toLoopsLeft(step, counts) > 0;
}
