import type { Locator, Page } from '@playwright/test';

import { isInsideScreen } from './layout';
import type { TimeSpentDialogLayout } from './layout.domain';

export function timeSpentDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'How long did it take?' });
}

export async function readTimeSpentDialogLayout(page: Page): Promise<TimeSpentDialogLayout> {
  const dialog = timeSpentDialog(page);
  const parts = [
    dialog.getByText('How long did it take?', { exact: true }),
    dialog.getByText(/^Suggested answer for /),
    dialog.getByLabel('Time spent', { exact: true }),
  ];
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));
  const uncut = await Promise.all(parts.map(isUncut));

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    arePartsOnScreen: onScreen.every(Boolean),
    arePartsUncut: uncut.every(Boolean),
  };
}

async function isUncut(part: Locator): Promise<boolean> {
  return part.evaluate(
    element =>
      element.scrollWidth <= element.clientWidth && element.scrollHeight <= element.clientHeight
  );
}
