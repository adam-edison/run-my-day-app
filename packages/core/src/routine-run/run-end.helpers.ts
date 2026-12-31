import { Temporal } from 'temporal-polyfill';

import { toClockText } from '../day-and-time/user-date.helpers';
import { toBackgroundEndsAt } from './background-step.helpers';
import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import type { ExpectedPlay, ExpectedReturn, RunEndState } from './run-end.domain';
import { toExpectedSeconds } from './run-time.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function toRunEndText(
  state: RunEndState & Pick<RoutineRunState, 'timeZone' | 'blockEndsAt'>,
  now: number
): string {
  const endsAt = state.blockEndsAt ?? toRunEndsAt(state, now);
  const instant = Temporal.Instant.fromEpochMilliseconds(endsAt);
  return toClockText(instant, state.timeZone);
}

function toRunEndsAt(state: RunEndState, now: number): number {
  const { runId, steps, currentIndex, currentEndsAt, viewEndsAt, pausedAt, background } = state;
  const pausedMilliseconds = pausedAt === null ? 0 : now - pausedAt;
  const stepEndsAt = Math.max(currentEndsAt + pausedMilliseconds, now);
  const counting = background.filter(task => task.endedAt === null);
  const play: ExpectedPlay = {
    time: Math.min(stepEndsAt, viewEndsAt + pausedMilliseconds),
    stepsLeft: steps.slice(currentIndex + 1).reverse(),
    returns: counting.map(task => ({
      endsAt: toBackgroundEndsAt(task),
      steps: task.steps.slice(task.currentIndex + 1),
      isAwaited: task.origin.runId === runId,
    })),
  };

  while (play.stepsLeft.length > 0 || play.returns.some(({ isAwaited }) => isAwaited)) {
    playNext(play, runId);
  }

  return play.time;
}

function playNext(play: ExpectedPlay, runId: string): void {
  const ended = play.returns.filter(({ endsAt }) => endsAt <= play.time);

  if (ended.length > 0) {
    play.returns = play.returns.filter(({ endsAt }) => endsAt > play.time);
    placeReturns(play, ended);
    return;
  }

  const step = play.stepsLeft.pop();

  if (step === undefined) {
    play.time = Math.min(...play.returns.map(({ endsAt }) => endsAt));
    return;
  }

  if (step.runsInBackground === true) {
    const steps = play.stepsLeft.filter(({ entryKey }) => entryKey === step.entryKey).reverse();
    const isAwaited = step.returned === undefined || step.returned.origin.runId === runId;
    play.stepsLeft = play.stepsLeft.filter(({ entryKey }) => entryKey !== step.entryKey);
    play.returns.push({ endsAt: play.time + toMilliseconds(step), steps, isAwaited });
    return;
  }

  play.time += toMilliseconds(step);
}

function placeReturns(play: ExpectedPlay, ended: ExpectedReturn[]): void {
  const inOrder = [...ended].sort((one, other) => one.endsAt - other.endsAt);
  const returning = inOrder.flatMap(({ endsAt, steps, isAwaited }) => {
    const [next, ...later] = steps;

    if (next?.runsInBackground !== true) {
      return steps;
    }

    play.returns.push({ endsAt: endsAt + toMilliseconds(next), steps: later, isAwaited });
    return [];
  });
  play.stepsLeft.push(...returning.reverse());
}

function toMilliseconds(step: RunStep): number {
  return toExpectedSeconds(step) * MILLISECONDS_PER_SECOND;
}
