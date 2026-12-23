import type { RunPillState, RunPillTime } from './routine-run.domain';
import {
  toCountdownText,
  toOvertimeLabel,
  toOvertimeText,
  toTimeLeftLabel,
} from './run-time.helpers';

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

export function toRunPillTime(state: RunPillState, now: number): RunPillTime {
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
