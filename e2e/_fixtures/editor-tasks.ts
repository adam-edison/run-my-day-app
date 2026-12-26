import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { addTask } from './routine-run';
import type { CreatedTask } from './routine-run.domain';

export const cleaningSteps = [
  'Clear the counters',
  'Load the dishwasher',
  'Scrub the stove',
  'Wipe the counters',
  'Clean the sink',
  'Empty the trash',
  'Wipe the fridge',
  'Clean the microwave',
  'Sweep the floor',
  'Mop the floor',
  'Shake the rug',
  'Put out fresh towels',
];

export function addCleaningTask(page: Page): Promise<CreatedTask> {
  return addTask(page, {
    title: 'Clean the kitchen',
    status: 'ready',
    steps: cleaningSteps.map(title => ({ title, estimateSeconds: 300 })),
  });
}

export function addCleaningTaskWithGroupAtTheEnd(page: Page): Promise<CreatedTask> {
  const groupId = randomUUID();
  return addTask(page, {
    title: 'Clean the kitchen',
    status: 'ready',
    steps: cleaningSteps.map((title, index) => ({
      title,
      estimateSeconds: 300,
      ...(index >= 10 ? { groupId } : {}),
    })),
    groups: [{ id: groupId, name: 'Finish', loopCount: 2, position: 10 }],
  });
}
