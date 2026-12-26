import type { RoutineRunEvent, RoutineRunState } from '../routine-run/routine-run.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { MediaAction, UntimedActionType } from './media-buttons.domain';

const mediaActionLabels: Record<MediaAction['type'], string> = {
  markStepDone: 'Mark the step done',
  pauseOrResume: 'Pause or resume',
  pauseForSetTime: 'Pause for a set time',
  addTime: 'Add time',
  skipStep: 'Skip the step',
  skipTask: 'Skip the whole task',
  stopRun: 'Stop the run',
  toggleScreenOn: 'Keep the screen on or off',
  doNothing: 'Do nothing',
};

export const mediaActionChoices = Object.entries(mediaActionLabels).map(([type, label]) => ({
  type: type as MediaAction['type'],
  label,
}));

const runEvents: Record<UntimedActionType, RoutineRunEvent[]> = {
  markStepDone: [{ type: 'doneConfirmed' }],
  skipStep: [{ type: 'stepSkipped' }],
  skipTask: [{ type: 'taskSkipped' }],
  stopRun: [{ type: 'stopConfirmed' }],
  toggleScreenOn: [],
  doNothing: [],
};

export function toMediaActionText(action: MediaAction): string {
  if (action.type === 'pauseForSetTime') {
    return `Pause for ${formatEstimate(action.lengthSeconds)}`;
  }

  if (action.type === 'addTime') {
    return `Add ${formatEstimate(action.lengthSeconds)}`;
  }

  return mediaActionLabels[action.type];
}

export function toMediaRunEvents(
  action: MediaAction,
  { pausedAt }: Pick<RoutineRunState, 'pausedAt'>
): RoutineRunEvent[] {
  if (action.type === 'pauseOrResume') {
    return [{ type: pausedAt === null ? 'paused' : 'resumed' }];
  }

  if (action.type === 'pauseForSetTime') {
    return [{ type: 'paused', lengthSeconds: action.lengthSeconds }];
  }

  if (action.type === 'addTime') {
    return [{ type: 'extended', addedSeconds: action.lengthSeconds }];
  }

  return runEvents[action.type];
}
