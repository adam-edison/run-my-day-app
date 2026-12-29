import { assertEvent } from 'xstate';

import { toContentsWithoutTask, toLeavingTasks } from './background-task.helpers';
import type { BackgroundStepEnd, TaskPlacement } from './background-task.domain';
import { toFollowedInnerRuns } from './inner-run.helpers';
import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { readNow } from './routine-run-steps.helpers';
import { withViewsPlanned } from './run-joining.helpers';

export const backgroundStepLeft = {
  guard: 'isAtBackgroundStep',
  target: 'advancing',
  reenter: true,
  actions: ['handOverTask', 'leaveTask', 'saveRun'],
} as const;

export const waitingState = {
  always: { guard: 'hasNextStep', target: 'advancing' },
  on: { tasksPlaced: { target: 'advancing', actions: ['placeTasks', 'saveRun'] } },
} as const;

export const backgroundGuards = {
  isAtBackgroundStep: ({ context }: RoutineRunPieceInput) =>
    context.steps[context.currentIndex]?.runsInBackground === true,
  hasNextStep: ({ context }: RoutineRunPieceInput) => context.currentIndex < context.steps.length,
  isWaitingForTask: ({ context }: RoutineRunPieceInput) =>
    context.currentIndex >= context.steps.length && context.awayTaskIds.length > 0,
  isTaskStopped: ({ context }: RoutineRunPieceInput) =>
    context.currentIndex >= context.steps.length && context.stoppedTaskIds.length > 0,
};

export function createBackgroundContents(clock: RoutineRunClock) {
  return {
    taskHandedOver: ({ context }: RoutineRunPieceInput) => ({
      type: 'tasksLeft',
      tasks: toLeavingTasks(context),
    }),
    taskLeft: ({ context }: RoutineRunPieceInput) => {
      const contents = toContentsWithoutTask(context);
      return withViewsPlanned(context, contents);
    },
    tasksPlaced: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'tasksPlaced');
      const now = readNow(clock);
      const placed = toPlacedContents(context, event, now);
      const endTimes = event.ends.map(({ endedAt }) => endedAt);
      const placedAt = endTimes.length > 0 ? Math.max(...endTimes) : now;
      return { ...placed, ...toFollowedInnerRuns({ ...context, ...placed }, placedAt) };
    },
  };
}

export function listStartedKeys({
  steps,
  currentIndex,
}: Pick<RoutineRunContext, 'steps' | 'currentIndex'>): string[] {
  const started = steps.slice(0, currentIndex + 1);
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
    saves: ends.map(end => end.save),
  };
}

function toPlacedContents(context: RoutineRunContext, placement: TaskPlacement, now: number) {
  const { steps, currentIndex } = context;
  const { ends, returning, awayTaskIds, stoppedTaskIds } = placement;
  const placedKeys = listPlacedKeys(context);
  const started = steps.slice(0, currentIndex + 1);
  const left = steps.slice(currentIndex + 1).filter(step => !placedKeys.includes(step.entryKey));
  const { stepRuns, extensions, saves } = toEndContents(ends);
  const placed = {
    steps: [...started, ...returning, ...left],
    awayTaskIds,
    stoppedTaskIds: [...context.stoppedTaskIds, ...stoppedTaskIds],
    stepRuns: [...context.stepRuns, ...stepRuns],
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
  const currentStartedAt = isOver ? Math.max(...endTimes) : now;
  return { ...placed, currentStartedAt, pausedMilliseconds: 0, extendedMilliseconds: 0 };
}
