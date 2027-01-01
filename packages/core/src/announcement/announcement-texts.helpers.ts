import { freeTimeTitle } from '../day-timeline/timeline-moment.helpers';
import { toSpokenDuration } from '../routine-run/run-time.helpers';

const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export function toBlockStartText(blockName: string): string {
  return blockName;
}

export function toOverbookedText(blockName: string, overMinutes: number): string {
  return `${blockName} is overbooked by ${toSpokenDuration(overMinutes * SECONDS_PER_MINUTE)}`;
}

export function toBlockWarningText(blockName: string, leftSeconds: number): string {
  return `${blockName} ends in ${toSpokenDuration(leftSeconds)}`;
}

export function toLateBlockWarningText(blockName: string, leftMilliseconds: number): string {
  const wholeMinutes = Math.floor(leftMilliseconds / MILLISECONDS_PER_MINUTE);
  return wholeMinutes === 0
    ? `${blockName} ends in less than 1 minute`
    : toBlockWarningText(blockName, wholeMinutes * SECONDS_PER_MINUTE);
}

export function toBlockEndText(blockName: string): string {
  return `${blockName} ended`;
}

export function toFreeTimeText(endText: string, nextTitle: string | null): string {
  const free = `${freeTimeTitle} until ${endText}`;
  return nextTitle === null ? free : `${free}, then ${nextTitle}`;
}

export function toRestOfDayText(): string {
  return `${freeTimeTitle} for the rest of the day`;
}

export function toRoutineStartText(routineName: string): string {
  return routineName;
}

export function toRoutineCompleteText(routineName: string): string {
  return `${routineName} complete`;
}

export function toResumingText(taskTitle: string): string {
  return `Resuming ${taskTitle}`;
}

export function toStepStartText(stepTitle: string): string {
  return stepTitle;
}
