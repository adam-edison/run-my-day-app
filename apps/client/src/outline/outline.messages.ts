import type { OutlineLine } from '@run-my-day/core/routine';

export const outlineMessages = {
  title: 'Outline',
  loading: 'Loading the outline…',
  failed: 'The outline could not be loaded.',
  close: 'Close outline',
  open: 'Outline',
};

export const outlineKindLabels: Record<OutlineLine['kind'], string> = {
  routine: 'Routine',
  task: 'Task',
  group: 'Step group',
  step: 'Step',
};

export function toOutlineKindText({ kind, loopCount }: OutlineLine): string {
  const label = outlineKindLabels[kind];
  return loopCount === null || loopCount === 1 ? label : `${label}, ${loopCount} loops`;
}
