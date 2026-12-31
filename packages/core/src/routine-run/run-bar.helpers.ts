import { toBackgroundSteps } from './background-step.helpers';
import type { RoutineRunState } from './routine-run.domain';
import type { RunBarState, RunBarStep, RunBarTime } from './run-bar.domain';
import {
  toCountdownText,
  toOvertimeLabel,
  toOvertimeText,
  toTimeLeftLabel,
} from './run-time.helpers';

export const NOT_STARTED = 'Not started';

const MILLISECONDS_PER_SECOND = 1000;
const FULL_PERCENT = 100;

export function toFillPercent(leftMilliseconds: number, totalMilliseconds: number): number {
  if (totalMilliseconds === 0) {
    return 0;
  }

  const positiveLeft = Math.max(leftMilliseconds, 0);
  const left = Math.min(positiveLeft, totalMilliseconds);
  return (left / totalMilliseconds) * FULL_PERCENT;
}

export function toRunBarStep(state: RoutineRunState, now: number): RunBarStep {
  const { steps, currentIndex, phase } = state;
  const [awaited] = phase === 'waiting' ? toBackgroundSteps(state) : [];

  const stepTitle = steps[currentIndex]?.stepTitle ?? '';

  if (phase === 'held') {
    const time = { text: NOT_STARTED, label: 'not started', fillPercent: FULL_PERCENT };
    return { stepTitle, time };
  }

  if (awaited === undefined) {
    return { stepTitle, time: toRunBarTime(state, now) };
  }

  const countdown = {
    steps: [awaited],
    currentIndex: 0,
    currentEndsAt: awaited.endsAt,
    pausedAt: null,
    isOvertime: false,
  };
  const countedNow = Math.max(now, awaited.countsFrom);
  return { stepTitle: awaited.stepTitle, time: toRunBarTime(countdown, countedNow) };
}

export function toRunBarTime(state: RunBarState, now: number): RunBarTime {
  const { steps, currentIndex, currentEndsAt, pausedAt, isOvertime } = state;
  const leftMilliseconds = currentEndsAt - (pausedAt ?? now);
  const estimateSeconds = steps[currentIndex]?.estimateSeconds ?? 0;
  const totalMilliseconds = estimateSeconds * MILLISECONDS_PER_SECOND;
  const fillPercent = isOvertime ? 0 : toFillPercent(leftMilliseconds, totalMilliseconds);

  if (pausedAt !== null) {
    return { text: 'Paused', label: 'paused', fillPercent };
  }

  if (isOvertime) {
    const text = toOvertimeText(-leftMilliseconds);
    return { text, label: toOvertimeLabel(-leftMilliseconds), fillPercent };
  }

  const label = toTimeLeftLabel(leftMilliseconds);
  return { text: toCountdownText(leftMilliseconds), label, fillPercent };
}
