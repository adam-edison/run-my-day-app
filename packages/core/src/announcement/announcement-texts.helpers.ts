import { toSpokenDuration } from '../routine-run/run-time.helpers';

export function toRoutineStartText(routineName: string): string {
  return routineName;
}

export function toRoutineCompleteText(routineName: string): string {
  return `${routineName} complete`;
}

export function toResumingText(taskTitle: string): string {
  return `Resuming ${taskTitle}`;
}

export function toStepStartText(stepTitle: string, estimateSeconds: number): string {
  return `${stepTitle}, ${toSpokenDuration(estimateSeconds)}`;
}
