import { and } from 'xstate';

import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import type { PausedAhead } from './run-catch-up.domain';
import { readNow } from './routine-run-steps.helpers';
import { toContextAfterPause, toPausedContents } from './run-pause.helpers';
import { toCurrentEndsAt, toViewEndsAt } from './run-time.helpers';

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
      const { pausesAt, steps, currentIndex } = context;
      const isPlanned = pausesAt !== null && pausesAt < toBlockEndsAt(context);
      return isPlanned && currentIndex < steps.length && !isStepOverBy(context, pausesAt);
    },
    isBlockPast: ({ context }: RoutineRunPieceInput) => {
      const { steps, currentIndex } = context;
      const endsAt = toBlockEndsAt(context);
      const isPast = endsAt <= readNow(clock);
      return isPast && currentIndex < steps.length && !isStepOverBy(context, endsAt);
    },
    isStepOverdue: ({ context }: RoutineRunPieceInput) => {
      const { isStepStarted, pausedAt, currentStartedAt } = context;
      const isWaitingToStart = !isStepStarted && pausedAt === null;
      return isWaitingToStart && currentStartedAt < toBlockEndsAt(context);
    },
    isStepOverBeforeBlockEnd: ({ context, event }: RoutineRunPieceInput) =>
      event.type === 'blockEnded' && isStepOverBy(context, event.endedAt),
  };
}

export const catchUpContents = {
  pausedAsPlanned: ({ context }: RoutineRunPieceInput) => toContentsAtPlannedPause(context),
  pausePlanKept: ({ context, event }: RoutineRunPieceInput) => {
    const { pausesAt, currentStartedAt } = context;
    const isStillAhead = pausesAt !== null && currentStartedAt < pausesAt;
    const heldFrom = event.type === 'tasksPlaced' ? event.heldFrom : null;
    return { pausesAt: heldFrom ?? (isStillAhead ? pausesAt : null) };
  },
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

function toBlockEndsAt({ block }: Pick<RoutineRunContext, 'block'>): number {
  return block?.endsAt ?? Number.POSITIVE_INFINITY;
}

function isStepOverBy(context: Omit<PausedAhead, 'pausesAt'>, moment: number): boolean {
  const played = toContextAfterPause(context, moment);
  const step = played.steps[played.currentIndex];

  if (step === undefined || played.pausedAt !== null || played.currentStartedAt >= moment) {
    return false;
  }

  const isLeaving = step.runsInBackground === true;
  const isTimeUp = !step.waitForDone && toCurrentEndsAt(played) <= moment;
  return isLeaving || isTimeUp || toViewEndsAt(played) <= moment;
}
