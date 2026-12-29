import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import type { RunStep } from './saved-run.domain';
import { readNow, toCurrentRealSeconds, toStepRunContents } from './routine-run-steps.helpers';
import { toPlacesWithoutTask } from './run-places.helpers';
import { withViewsPlanned } from './run-joining.helpers';
import { toContextAfterPause, toResumedContents } from './run-pause.helpers';

export const skipTransitions = {
  stepSkipped: { target: 'advancing', actions: ['skipStep', 'saveRun'] },
  taskSkipped: { target: 'advancing', actions: ['skipTask', 'saveRun'] },
} as const;

export function createSkipContents(clock: RoutineRunClock) {
  return {
    stepSkipped: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const resumed = toResumedContext(context, now);
      const skipped = toSkippedStepContents(resumed, now);
      return withViewsPlanned(resumed, skipped);
    },
    taskSkipped: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const resumed = toResumedContext(context, now);
      const skipped = toSkippedTaskContents(resumed, now);
      return withViewsPlanned(resumed, skipped);
    },
  };
}

function toResumedContext(context: RoutineRunContext, now: number): RoutineRunContext {
  const played = toContextAfterPause(context, now);
  const { pauseChanges } = toResumedContents(played, now);
  const secondsBeforeSkip = toCurrentRealSeconds(played, now);
  const steps = played.steps.map((step, index) =>
    index === played.currentIndex ? { ...step, secondsBeforeSkip } : step
  );
  return { ...played, steps, pauseChanges };
}

function toSkippedStepContents(context: RoutineRunContext, endedAt: number) {
  const { currentIndex, skippedIndexes } = context;
  return {
    ...toStepRunContents(context, { outcome: 'skipped', realSeconds: 0, endedAt }),
    currentIndex: currentIndex + 1,
    skippedIndexes: [...skippedIndexes, currentIndex],
  };
}

function toSkippedTaskContents(context: RoutineRunContext, endedAt: number) {
  const { steps, currentIndex } = context;
  const entryKey = steps[currentIndex]?.entryKey;
  const left = steps.slice(currentIndex);
  const loopsLeft = left
    .filter(step => step.entryKey === entryKey)
    .map(step => ({ secondsBeforeSkip: 0, ...step }));
  const others = left.filter(step => step.entryKey !== entryKey);
  const skippedIndexes = loopsLeft.map((_, index) => currentIndex + index);
  const { stepRuns = [], ...contents } = toStepRunContents(context, {
    outcome: 'skipped',
    realSeconds: 0,
    endedAt,
  });
  const laterRuns = toLaterSteps(loopsLeft).map(({ taskId, stepId, estimateSeconds }) => ({
    taskId,
    stepId,
    startedAt: new Date(endedAt).toISOString(),
    estimateSeconds,
    realSeconds: 0,
    outcome: 'skipped' as const,
  }));
  return {
    ...contents,
    places: toPlacesWithoutTask(context.places, entryKey),
    steps: [...steps.slice(0, currentIndex), ...loopsLeft, ...others],
    stepRuns: [...stepRuns, ...laterRuns],
    currentIndex: currentIndex + loopsLeft.length,
    skippedIndexes: [...context.skippedIndexes, ...skippedIndexes],
  };
}

function toLaterSteps(loopsLeft: RunStep[]): RunStep[] {
  const stepIds = loopsLeft.map(({ stepId }) => stepId);
  return loopsLeft.filter(({ stepId }, index) => index > 0 && stepIds.indexOf(stepId) === index);
}
