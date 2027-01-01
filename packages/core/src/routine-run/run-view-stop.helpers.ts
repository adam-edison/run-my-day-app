import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { readNow, toCurrentRealSeconds, toStepRunContents } from './routine-run-steps.helpers';
import { toBlockAfterViewStop } from './run-block.helpers';
import { toContextAfterPause } from './run-pause.helpers';
import type { StepSave } from './run-save.domain';
import type { RunStep } from './run-step.domain';
import type { StoppedStep } from './run-view-stop.domain';
import { toCurrentEndsAt, toSecondsNeeded, toViewEndsAt } from './run-time.helpers';

export const stoppedByView = {
  guard: 'isViewOver',
  target: 'advancing',
  actions: ['stopStepOfView', 'saveRun'],
} as const;

export function createViewStopGuards(clock: RoutineRunClock) {
  return {
    isViewOver: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return listViewStops(played, now).length > 0;
    },
  };
}

export function createViewStopContents(clock: RoutineRunClock) {
  return {
    viewStopped: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const played = toContextAfterPause(context, now);
      return toViewStopContents(played, now);
    },
  };
}

export function toInterruptSave(runId: string, step: RunStep, realSeconds: number): StepSave {
  const { taskId, stepId, stepTitle, completionCount, elapsedSeconds = 0 } = step;
  const request = {
    id: taskId,
    stepId,
    elapsedSeconds: elapsedSeconds + realSeconds,
    completionCount,
    runId,
  };
  return { type: 'interruptStep', request, stepTitle };
}

export function listUnfinishedSteps({ steps }: Pick<RoutineRunContext, 'steps'>): StoppedStep[] {
  const lastPlays = steps.filter(({ stepId }, index) =>
    steps.slice(index + 1).every(later => later.stepId !== stepId)
  );
  return lastPlays.flatMap(toStoppedSteps);
}

export function toStoppedSteps(step: RunStep): StoppedStep[] {
  const { stepId, stepTitle, stoppedAfterSeconds } = step;

  if (stoppedAfterSeconds === undefined) {
    return [];
  }

  const leftSeconds = Math.max(0, toSecondsNeeded(step) - stoppedAfterSeconds);
  return [{ stepId, stepTitle, playedSeconds: stoppedAfterSeconds, leftSeconds }];
}

function toViewStopContents(context: RoutineRunContext, now: number): Partial<RoutineRunContext> {
  const step = context.steps[context.currentIndex];
  const [endedAt] = listViewStops(context, now);

  if (step === undefined || endedAt === undefined) {
    return {};
  }

  const { steps, currentIndex, saves } = context;
  const realSeconds = toCurrentRealSeconds(context, endedAt);
  const stopped = { ...step, stoppedAfterSeconds: realSeconds };
  return {
    ...context,
    ...toStepRunContents(context, {
      outcome: 'interrupted',
      stopReason: 'viewTimeUp',
      realSeconds,
      endedAt,
    }),
    ...toBlockAfterViewStop(context, { realSeconds, endedAt }),
    steps: steps.map((other, index) => (index === currentIndex ? stopped : other)),
    currentIndex: currentIndex + 1,
    saves: [...saves, toInterruptSave(context.runId, step, realSeconds)],
  };
}

function listViewStops(context: RoutineRunContext, now: number): number[] {
  const { steps, currentIndex, isStepStarted, pausedAt } = context;
  const endsAt = toViewEndsAt(context);

  if (!isStepStarted || pausedAt !== null || endsAt > now) {
    return [];
  }

  const endsAlone = steps[currentIndex]?.waitForDone === false;
  return endsAlone && toCurrentEndsAt(context) <= endsAt ? [] : [endsAt];
}
