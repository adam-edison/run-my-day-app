import type { OutlineLine } from '@run-my-day/core/routine';

export const outlineMessages = {
  title: 'Outline',
  loading: 'Loading the outline…',
  failed: 'The outline could not be loaded.',
  tryAgain: 'Try again',
  close: 'Close outline',
  open: 'Outline',
  openShort: 'Outline',
};

export const outlineKindLabels: Record<OutlineLine['kind'], string> = {
  routine: 'Routine',
  task: 'Task',
  group: 'Step group',
  step: 'Step',
};
