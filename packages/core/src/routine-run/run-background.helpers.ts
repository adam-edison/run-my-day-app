import { assertEvent } from 'xstate';

import { toContentsWithoutTask, toLeavingTasks } from './background-task.helpers';
import type { TaskPlacement } from './background-task.domain';
import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { readNow } from './routine-run-steps.helpers';

export const backgroundStepLeft = {
  guard: 'isAtBackgroundStep',
  target: 'advancing',
  reenter: true,
  actions: ['handOverTask', 'leaveTask', 'saveRun'],
} as const;

export const waitingState = {
  on: { tasksPlaced: { target: 'advancing', actions: ['placeTasks', 'saveRun'] } },
} as const;

export const backgroundGuards = {
  isAtBackgroundStep: ({ context }: RoutineRunPieceInput) =>
    context.steps[context.currentIndex]?.runsInBackground === true,
  isWaitingForTask: ({ context }: RoutineRunPieceInput) =>
    context.currentIndex >= context.steps.length && context.awayTaskIds.length > 0,
};

export function createBackgroundContents(clock: RoutineRunClock) {
  return {
    taskHandedOver: ({ context }: RoutineRunPieceInput) => ({
      type: 'tasksLeft',
      tasks: toLeavingTasks(context),
    }),
    taskLeft: ({ context }: RoutineRunPieceInput) => toContentsWithoutTask(context),
    tasksPlaced: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'tasksPlaced');
      const now = readNow(clock);
      return toPlacedContents(context, event, now);
    },
    backgroundStepEnded: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'backgroundStepEnded');
      return {
        stepRuns: [...context.stepRuns, event.stepRun],
        extensions: [...context.extensions, ...event.extensions],
        saves: [...context.saves, event.save],
      };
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

function toPlacedContents(
  context: RoutineRunContext,
  { returning, awayTaskIds }: TaskPlacement,
  now: number
) {
  const { steps, currentIndex } = context;
  const placedKeys = listPlacedKeys(context);
  const started = steps.slice(0, currentIndex + 1);
  const left = steps.slice(currentIndex + 1).filter(step => !placedKeys.includes(step.entryKey));
  const placed = { steps: [...started, ...returning, ...left], awayTaskIds };
  const isWaiting = currentIndex >= steps.length;
  return isWaiting
    ? { ...placed, currentStartedAt: now, pausedMilliseconds: 0, extendedMilliseconds: 0 }
    : placed;
}
