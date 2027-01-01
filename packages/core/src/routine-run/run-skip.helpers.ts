import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { toRoutineOwner } from './inner-run.helpers';
import type { RunStep } from './run-step.domain';
import { readNow, toCurrentRealSeconds, toStepRunContents } from './routine-run-steps.helpers';
import { toBlockAfterStep, toBlockAfterTaskSkip } from './run-block.helpers';
import { toContextAfterPause, toResumedContents } from './run-pause.helpers';
import { toPlaceInRun } from './step-run-place.helpers';

export const skipTransitions = {
  stepSkipped: { target: 'advancing', actions: ['skipStep', 'saveRun'] },
  taskSkipped: { target: 'advancing', actions: ['skipTask', 'saveRun'] },
} as const;

export function createSkipContents(clock: RoutineRunClock) {
  return {
    stepSkipped: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const resumed = toResumedContext(context, now);
      return toSkippedStepContents(resumed, now);
    },
    taskSkipped: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const resumed = toResumedContext(context, now);
      return toSkippedTaskContents(resumed, now);
    },
  };
}

export function toLaterSteps(loopsLeft: RunStep[]): RunStep[] {
  const stepIds = loopsLeft.map(({ stepId }) => stepId);
  return loopsLeft.filter(({ stepId }, index) => index > 0 && stepIds.indexOf(stepId) === index);
}

function toResumedContext(context: RoutineRunContext, now: number): RoutineRunContext {
  const played = toContextAfterPause(context, now);
  const { pauseChanges } = toResumedContents(played, now);
  return { ...played, pauseChanges };
}

function toSkippedStepContents(context: RoutineRunContext, endedAt: number) {
  const { currentIndex, skippedIndexes } = context;
  const playedSeconds = toPlayedSeconds(context, endedAt);
  return {
    ...toStepRunContents(context, { outcome: 'skipped', realSeconds: 0, endedAt }),
    ...toBlockAfterStep(context, { outcome: 'skipped', playedSeconds }, endedAt),
    currentIndex: currentIndex + 1,
    skippedIndexes: [...skippedIndexes, currentIndex],
  };
}

function toSkippedTaskContents(context: RoutineRunContext, endedAt: number) {
  const { steps, currentIndex } = context;
  const entryKey = steps[currentIndex]?.entryKey;
  const left = steps.slice(currentIndex);
  const loopsLeft = left.filter(step => step.entryKey === entryKey);
  const others = left.filter(step => step.entryKey !== entryKey);
  const skippedIndexes = loopsLeft.map((_, index) => currentIndex + index);
  const { stepRuns = [], ...contents } = toStepRunContents(context, {
    outcome: 'skipped',
    realSeconds: 0,
    endedAt,
  });
  const laterRuns = toLaterSteps(loopsLeft).map(step => ({
    taskId: step.taskId,
    stepId: step.stepId,
    startedAt: new Date(endedAt).toISOString(),
    estimateSeconds: step.estimateSeconds,
    realSeconds: 0,
    outcome: 'skipped' as const,
    pausedSeconds: 0,
    addedSeconds: 0,
    place: toPlaceInRun(context, step, currentIndex + loopsLeft.indexOf(step)),
    skippedAfterMilliseconds: 0,
    ...toRoutineOwner(step),
  }));
  return {
    ...contents,
    ...toBlockAfterTaskSkip(context, { realSeconds: toPlayedSeconds(context, endedAt), endedAt }),
    steps: [...steps.slice(0, currentIndex), ...loopsLeft, ...others],
    stepRuns: [...stepRuns, ...laterRuns],
    currentIndex: currentIndex + loopsLeft.length,
    skippedIndexes: [...context.skippedIndexes, ...skippedIndexes],
  };
}

function toPlayedSeconds(context: RoutineRunContext, endedAt: number): number {
  return context.isStepStarted ? toCurrentRealSeconds(context, endedAt) : 0;
}
