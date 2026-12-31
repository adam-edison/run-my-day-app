import { toRoutineOwner } from './inner-run.helpers';
import type { OwnedByRoutine, RoutineRunState } from './routine-run.domain';
import type { PausedStep } from './run-pause.domain';
import type { PauseChange } from './run-record.domain';
import { toCountdownText } from './run-time.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export const pauseStates = {
  starting: { always: [{ guard: 'isPauseTimed', target: 'timed' }, { target: 'untimed' }] },
  timed: {
    after: {
      pauseTimeLeft: {
        target: '#routineRun.active.run.advancing',
        actions: ['resumeStep', 'saveRun'],
      },
    },
  },
  untimed: {},
} as const;

export function toPauseText(
  { pausedAt, pauseSeconds }: Pick<RoutineRunState, 'pausedAt' | 'pauseSeconds'>,
  now: number
): string {
  if (pauseSeconds === null) {
    return 'Paused';
  }

  const leftMilliseconds = toPauseEndsAt({ pausedAt, pauseSeconds }) - now;
  const shownMilliseconds = Math.min(leftMilliseconds, pauseSeconds * MILLISECONDS_PER_SECOND);
  return `Paused, resumes in ${toCountdownText(shownMilliseconds)}`;
}

export function toPauseEndsAt({
  pausedAt,
  pauseSeconds,
}: Pick<PausedStep, 'pausedAt' | 'pauseSeconds'>): number {
  return pausedAt === null || pauseSeconds === null
    ? Number.POSITIVE_INFINITY
    : pausedAt + pauseSeconds * MILLISECONDS_PER_SECOND;
}

export function toContextAfterPause<Paused extends PausedStep>(context: Paused, now: number) {
  const pauseEndsAt = toPauseEndsAt(context);
  return pauseEndsAt > now ? context : { ...context, ...toResumedContents(context, pauseEndsAt) };
}

export function toPausedContents(context: PausedStep, now: number, pauseSeconds: number | null) {
  return {
    pausedAt: now,
    pauseSeconds,
    currentStartedAt: toStepStart(context, now),
    pausedMilliseconds: toPausedMilliseconds(context, now),
    pauseChanges: toPauseChanges(context, now, { type: 'paused', lengthSeconds: pauseSeconds }),
  };
}

export function toResumedContents(context: PausedStep, now: number) {
  const pauseChanges =
    context.pausedAt === null
      ? context.pauseChanges
      : toPauseChanges(context, now, { type: 'resumed' });
  return {
    pausedAt: null,
    pauseSeconds: null,
    currentStartedAt: toStepStart(context, now),
    pausedMilliseconds: toPausedMilliseconds(context, now),
    pauseChanges,
  };
}

function toStepStart({ currentStartedAt, isStepStarted }: PausedStep, now: number): number {
  return isStepStarted ? currentStartedAt : now;
}

function toPausedMilliseconds(
  { pausedAt, pausedMilliseconds, isStepStarted }: PausedStep,
  now: number
): number {
  if (!isStepStarted) {
    return 0;
  }

  return pausedAt === null ? pausedMilliseconds : pausedMilliseconds + now - pausedAt;
}

function toPauseChanges(
  { steps, currentIndex, pauseChanges, isStepStarted }: PausedStep,
  now: number,
  change: { type: 'paused'; lengthSeconds: number | null } | { type: 'resumed' }
): OwnedByRoutine<PauseChange>[] {
  const step = steps[currentIndex];

  if (step === undefined || !isStepStarted) {
    return pauseChanges;
  }

  const { taskId, stepId } = step;
  const occurredAt = new Date(now).toISOString();
  return [...pauseChanges, { ...change, taskId, stepId, occurredAt, ...toRoutineOwner(step) }];
}
