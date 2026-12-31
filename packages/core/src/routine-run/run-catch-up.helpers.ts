import { and } from 'xstate';

import type { RoutineRunClock, RoutineRunPieceInput } from './routine-run.domain';
import type { PausedAhead } from './run-catch-up.domain';
import { readNow } from './routine-run-steps.helpers';
import { toContextAfterPause, toPausedContents } from './run-pause.helpers';
import { toCurrentEndsAt } from './run-time.helpers';

export const catchUpTransitions = [
  {
    guard: 'isPauseDue',
    target: 'advancing',
    reenter: true,
    actions: ['pauseAsPlanned', 'saveRun'],
  },
  {
    guard: and(['isBlockPast', 'isStepOverdue']),
    target: 'advancing',
    reenter: true,
    actions: ['startStep', 'followInnerRuns'],
  },
  {
    guard: 'isBlockPast',
    target: 'stopped',
    actions: ['endBlock', 'stopInnerRuns', 'saveRun'],
  },
] as const;

export const resumedLater = {
  guard: 'isPausePlanned',
  target: 'advancing',
  actions: ['endStepAtTimeUp', 'saveRun', 'raiseResumed'],
} as const;

export function createCatchUpGuards(clock: RoutineRunClock) {
  return {
    isPausePlanned: ({ context }: RoutineRunPieceInput) => context.pausesAt !== null,
    isPauseDue: ({ context }: RoutineRunPieceInput) => {
      const { block, pausesAt, steps, currentIndex } = context;
      const isBeforeBlockEnd = block === null || pausesAt === null || pausesAt < block.endsAt;
      const hasStep = currentIndex < steps.length;
      return pausesAt !== null && hasStep && isBeforeBlockEnd && !isStepOverBy(context, pausesAt);
    },
    isBlockPast: ({ context }: RoutineRunPieceInput) => {
      const { block, steps, currentIndex } = context;
      const isPast = block !== null && block.endsAt <= readNow(clock);
      return isPast && currentIndex < steps.length && !isStepOverBy(context, block.endsAt);
    },
    isStepOverdue: ({ context }: RoutineRunPieceInput) => {
      const { block, isStepStarted, pausedAt, currentStartedAt } = context;
      const isWaitingToStart = !isStepStarted && pausedAt === null;
      return isWaitingToStart && block !== null && currentStartedAt < block.endsAt;
    },
    isStepOverBeforeBlockEnd: ({ context, event }: RoutineRunPieceInput) =>
      event.type === 'blockEnded' && isStepOverBy(context, event.endedAt),
  };
}

export const catchUpContents = {
  pausedAsPlanned: ({ context }: RoutineRunPieceInput) => toContentsAtPlannedPause(context),
  pausePlanKept: ({ context: { pausesAt, currentStartedAt } }: RoutineRunPieceInput) => ({
    pausesAt: pausesAt !== null && currentStartedAt < pausesAt ? pausesAt : null,
  }),
};

export function withPlannedPause<Run extends Omit<PausedAhead, 'pausesAt'>>(
  run: Run
): Run & Pick<PausedAhead, 'pausesAt'> {
  const { pausedAt, pauseSeconds, isStepStarted, pauseChanges } = run;
  const isPaused = pausedAt !== null && pauseSeconds === null && isStepStarted;

  if (!isPaused || !isStepOverBy({ ...run, pausedAt: null }, pausedAt)) {
    return { ...run, pausesAt: null };
  }

  const pausedAtText = new Date(pausedAt).toISOString();
  const last = pauseChanges.at(-1);
  const isPauseLast = last?.type === 'paused' && last.occurredAt === pausedAtText;
  const earlierChanges = isPauseLast ? pauseChanges.slice(0, -1) : pauseChanges;
  return { ...run, pausedAt: null, pausesAt: pausedAt, pauseChanges: earlierChanges };
}

export function toContentsAtPlannedPause(context: PausedAhead): Partial<PausedAhead> {
  const { pausesAt, steps, currentIndex, currentStartedAt } = context;

  if (pausesAt === null || currentIndex >= steps.length) {
    return { pausesAt: null };
  }

  const isStepStarted = context.isStepStarted || currentStartedAt < pausesAt;
  const paused = toPausedContents({ ...context, isStepStarted }, pausesAt, null);
  return { ...paused, isStepStarted, pausesAt: null };
}

function isStepOverBy(context: Omit<PausedAhead, 'pausesAt'>, moment: number): boolean {
  const played = toContextAfterPause(context, moment);
  const step = played.steps[played.currentIndex];

  if (step === undefined || played.pausedAt !== null || played.currentStartedAt >= moment) {
    return false;
  }

  const isLeaving = step.runsInBackground === true;
  return isLeaving || (!step.waitForDone && toCurrentEndsAt(played) <= moment);
}
