import { randomUUID } from 'node:crypto';

import type { Locator, Page } from '@playwright/test';

import { addRoutine, addTask } from './routine-run';

export const runScreenLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

export const runStepsLaidOut = {
  isPageInsideScreenWidth: true,
  isTopBarOnScreen: true,
  areRowTextsInsideTheList: true,
  areRowsApart: true,
  areRowsTallEnough: true,
};

export async function addWorkoutRoutine(page: Page): Promise<void> {
  const setId = randomUUID();
  const wakeUp = await addTask(page, {
    title: 'Wake up',
    steps: [
      { title: 'Drink water', estimateSeconds: 60, waitForDone: true },
      { title: 'Open curtains', estimateSeconds: 60, waitForDone: true },
    ],
  });
  const workout = await addTask(page, {
    title: 'Morning workout',
    steps: [
      { title: 'Warm up', estimateSeconds: 120, waitForDone: true },
      { title: 'Squats', estimateSeconds: 90, waitForDone: true, groupId: setId },
      { title: 'Rest', estimateSeconds: 30, waitForDone: true, groupId: setId },
    ],
    groups: [{ id: setId, name: 'Set', loopCount: 3, position: 1 }],
  });
  const breakfast = await addTask(page, {
    title: 'Breakfast',
    steps: [{ title: 'Eat', estimateSeconds: 600, waitForDone: true }],
  });
  await addRoutine(page, 'Morning routine', [wakeUp, workout, breakfast]);
}

export function readShownStyle(
  part: Locator,
  property: 'color' | 'backgroundColor'
): Promise<string> {
  return part.evaluate((element, name) => getComputedStyle(element)[name], property);
}
