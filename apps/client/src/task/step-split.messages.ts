import { formatEstimate } from '@run-my-day/core/task';
import type { StepPart } from '@run-my-day/core/task-editor';

export const UNDO_SPLIT_LABEL = 'Undo the split';

export function toSplitTitle({ title }: StepPart): string {
  return `Split "${title}"`;
}

export function toSplitText(count: number): string {
  return `Split into ${count} steps`;
}

export function toPartNameLabel(place: number): string {
  return `Name of step ${place}`;
}

export function toPartLengthLabel(place: number, { estimateSeconds }: StepPart): string {
  return `Length of step ${place}, ${formatEstimate(estimateSeconds)}`;
}

export function toPartsTotalText(step: StepPart, parts: StepPart[]): string {
  const total = parts.reduce((sum, { estimateSeconds }) => sum + estimateSeconds, 0);
  const text = `${formatEstimate(total)} in total`;
  return total === step.estimateSeconds
    ? text
    : `${text}, was ${formatEstimate(step.estimateSeconds)}`;
}
