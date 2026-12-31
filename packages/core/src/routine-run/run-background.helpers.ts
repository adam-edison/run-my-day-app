import { assertEvent } from 'xstate';

import { toContentsWithoutTask, toLeavingTasks } from './background-task.helpers';
import type { BackgroundStepEnd, StartedSteps, TaskPlacement } from './background-task.domain';
import { toBlockAfterLeave } from './run-block.helpers';
import { toFollowedInnerRuns } from './inner-run.helpers';
import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { readNow } from './routine-run-steps.helpers';
import type { RunStep } from './run-step.domain';
import { listSentIndexes, toStepRunsOfRun } from './step-run-place.helpers';

export const backgroundStepLeft = {
  guard: 'isAtBackgroundStep',
  target: 'advancing',
  reenter: true,
  actions: ['startStep', 'followInnerRuns', 'handOverTask', 'leaveTask', 'saveRun'],
} as const;

export const waitingState = {
  always: { guard: 'hasStepLeft', target: 'advancing', actions: 'endWaiting' },
  on: {
    tasksPlaced: { target: 'advancing', actions: ['placeTasks', 'keepPausePlan', 'saveRun'] },
    resumed: { actions: ['followResume', 'saveRun'] },
  },
} as const;

export const backgroundGuards = {
  isAtBackgroundStep: ({ context }: RoutineRunPieceInput) =>
    context.steps[context.currentIndex]?.runsInBackground === true,
  isWaitingForTask: ({ context }: RoutineRunPieceInput) =>
    isAtEndOfOwnRun(context) && context.awayTaskIds.length > 0,
  hasStepLeft: ({ context }: RoutineRunPieceInput) => context.currentIndex < context.steps.length,
  isTaskStopped: ({ context }: RoutineRunPieceInput) =>
    isAtEndOfOwnRun(context) && context.stoppedTaskIds.length > 0,
};

export function createBackgroundContents(clock: RoutineRunClock) {
  return {
    waitingEnded: () => ({ currentStartedAt: readNow(clock) }),
    taskHandedOver: ({ context }: RoutineRunPieceInput) => ({
      type: 'tasksLeft',
      tasks: toLeavingTasks(context),
    }),
    taskLeft: ({ context }: RoutineRunPieceInput) => ({
      ...toContentsWithoutTask(context),
      ...toBlockAfterLeave(context, context.currentStartedAt),
      isStepStarted: false,
    }),
    tasksPlaced: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'tasksPlaced');
      const placed = toPlacedContents(context, event);
      const endTimes = event.ends.map(({ endedAt }) => endedAt);
      const placedAt = endTimes.length > 0 ? Math.max(...endTimes) : event.startsAt;
      return {
        ...placed,
        ...toFollowedInnerRuns({ ...context, ...placed }, placedAt),
        backgroundEndTimes: [...context.backgroundEndTimes, ...endTimes],
      };
    },
    waitingResumed: () => ({ currentStartedAt: readNow(clock) }),
  };
}

export function listStartedKeys(context: StartedSteps): string[] {
  const startedCount = countStartedSteps(context);
  const started = context.steps.slice(0, startedCount);
  return started.map(step => step.entryKey);
}

export function listPlacedKeys(context: RoutineRunContext): string[] {
  const startedKeys = listStartedKeys(context);
  const placed = context.steps.filter(
    step => step.returned !== undefined && !startedKeys.includes(step.entryKey)
  );
  const keys = placed.map(step => step.entryKey);
  return [...new Set(keys)];
}

export function toEndContents(ends: BackgroundStepEnd[]) {
  return {
    stepRuns: ends.map(end => end.stepRun),
    extensions: ends.flatMap(end => end.extensions),
    saves: ends.flatMap(end => (end.save === undefined ? [] : [end.save])),
  };
}

function isAtEndOfOwnRun({ source, steps, currentIndex }: RoutineRunContext): boolean {
  return source.type !== 'block' && currentIndex >= steps.length;
}

function countStartedSteps({ currentIndex, isStepStarted }: StartedSteps): number {
  return isStepStarted === false ? currentIndex : currentIndex + 1;
}

function withSkippedSteps(context: RoutineRunContext, added: RunStep[]): RoutineRunContext {
  const { steps, currentIndex, skippedIndexes } = context;
  return {
    ...context,
    steps: [...steps.slice(0, currentIndex), ...added, ...steps.slice(currentIndex)],
    currentIndex: currentIndex + added.length,
    skippedIndexes: [...skippedIndexes, ...added.map((_, index) => currentIndex + index)],
  };
}

function toPlacedContents(before: RoutineRunContext, placement: TaskPlacement) {
  const context = withSkippedSteps(before, placement.skippedLaterSteps);
  const { steps, currentIndex } = context;
  const { ends, skippedSteps, returning, awayTaskIds, stoppedTaskIds, startsAt } = placement;
  const placedKeys = listPlacedKeys(context);
  const startedCount = countStartedSteps(context);
  const started = steps.slice(0, startedCount);
  const left = steps.slice(startedCount).filter(step => !placedKeys.includes(step.entryKey));
  const { stepRuns, extensions, saves } = toEndContents(ends);
  const skippedIndexes = listSentIndexes(context, skippedSteps);
  const placed = {
    steps: [...started, ...returning, ...left],
    currentIndex,
    skippedIndexes: [...context.skippedIndexes, ...skippedIndexes],
    awayTaskIds,
    stoppedTaskIds: [...context.stoppedTaskIds, ...stoppedTaskIds],
    stepRuns: [...context.stepRuns, ...toStepRunsOfRun(context, stepRuns)],
    extensions: [...context.extensions, ...extensions],
    saves: [...context.saves, ...saves],
  };
  const isWaiting = currentIndex >= steps.length;
  const isStillWaiting = returning.length === 0 && awayTaskIds.length > 0;

  if (!isWaiting || isStillWaiting) {
    return placed;
  }

  const endTimes = ends.map(({ endedAt }) => endedAt);
  const isOver = returning.length === 0 && endTimes.length > 0;
  const currentStartedAt = isOver ? Math.max(...endTimes) : startsAt;
  return { ...placed, currentStartedAt, pausedMilliseconds: 0, extendedMilliseconds: 0 };
}
