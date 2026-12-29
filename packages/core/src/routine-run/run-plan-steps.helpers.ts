import { toLoopsLeft, toNextLoop, toRoundCount } from '../task/step-loops.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import type { Step, Task } from '../task/task.domain';
import type { RunGroup, RunStep } from './routine-run.domain';
import type { PlayedTask } from './run-plan.domain';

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
          runsInBackground: step.runsInBackground,
          loopNumber: loop + 1,
          loopCount: step.loopCount,
          group,
        }));
      })
    );
  });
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
        roundCount: readRoundCount(task, step),
        loopCount: step.loopCount,
        isLastOfStep: true,
        isLastOfTask: isNothingLeft && index === loopless.length - 1,
      },
    },
    stepTitle: step.title,
  }));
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
