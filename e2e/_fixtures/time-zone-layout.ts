import type { Page } from '@playwright/test';

import { countTextLines, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { TimeZoneListLayout } from './layout.domain';

export async function readTimeZoneListLayout(
  page: Page,
  choiceLabel: string
): Promise<TimeZoneListLayout> {
  const dialog = page.getByRole('dialog', { name: 'Time zone' });
  const matchingChoices = dialog.getByRole('radio').filter({ hasText: choiceLabel });
  const choice = dialog.getByRole('radio', { name: choiceLabel, exact: true });
  return {
    isDialogInsideScreen: await isInsideScreen(page, dialog),
    areChoicesInsideDialog: await isEachInside(matchingChoices, dialog),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    choiceLineCount: await countTextLines(choice),
  };
}
