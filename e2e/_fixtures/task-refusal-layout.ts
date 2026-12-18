import type { Page } from '@playwright/test';

import { hasNoOverlaps, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { TaskRefusalLayout } from './layout.domain';

export async function readTaskRefusalLayout(page: Page): Promise<TaskRefusalLayout> {
  const alert = page.getByRole('alert');
  const steps = page.getByRole('list', { name: 'Steps' });
  const bar = page.getByRole('toolbar', { name: 'Task actions' });
  await alert.scrollIntoViewIfNeeded();
  const [alertBox, stepsBox, barBox] = await Promise.all([
    alert.boundingBox(),
    steps.boundingBox(),
    bar.boundingBox(),
  ]);

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isAlertInsideScreen: await isInsideScreen(page, alert),
    isAlertApartFromStepsAndBar:
      hasNoOverlaps([alertBox, stepsBox]) && hasNoOverlaps([alertBox, barBox]),
  };
}
