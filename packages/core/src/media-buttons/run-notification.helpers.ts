import type { RoutineRunState } from '../routine-run/routine-run.domain';
import { toCountdownText, toOvertimeText, toStepTimeLeft } from '../routine-run/run-time.helpers';
import type { RunNotification } from './media-buttons.domain';

const MILLISECONDS_PER_SECOND = 1000;

export function toRunNotification(state: RoutineRunState, now: number): RunNotification {
  const step = state.steps[state.currentIndex];

  if (step === undefined) {
    throw new Error('The run has no current step');
  }

  const leftMilliseconds = toStepTimeLeft(state, now);
  const wholeSeconds = Math.ceil(leftMilliseconds / MILLISECONDS_PER_SECOND);
  const leftSeconds = Math.max(0, wholeSeconds);
  const lengthSeconds = Math.max(step.estimateSeconds, leftSeconds);
  return {
    title: step.stepTitle,
    text: `${toTimeText(state, leftMilliseconds)} · ${state.routineName}`,
    lengthSeconds,
    playedSeconds: lengthSeconds - leftSeconds,
  };
}

function toTimeText(
  { pausedAt, isOvertime }: Pick<RoutineRunState, 'pausedAt' | 'isOvertime'>,
  leftMilliseconds: number
): string {
  if (pausedAt !== null) {
    return 'Paused';
  }

  return isOvertime
    ? `${toOvertimeText(-leftMilliseconds).replace('+', '')} over`
    : `${toCountdownText(leftMilliseconds)} left`;
}
