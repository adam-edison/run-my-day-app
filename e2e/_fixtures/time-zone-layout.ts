import type { Page } from '@playwright/test';

import { countTextLines, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { TimeZoneListLayout } from './layout.domain';

export async function readTimeZoneListLayout(
  page: Page,
  choiceLabel: string
): Promise<TimeZoneListLayout> {
  const dialog = page.getByRole('dialog', { name: 'Time zone' });
  const matchingChoices = dialog.getByRole('radio').filter({ hasText: choiceLabel });
  const choices = await dialog.getByRole('radio').all();
  const choiceLineCounts = await Promise.all(choices.map(countTextLines));
  const field = page.getByRole('button', { name: /^Time zone, / });
  return {
    isDialogInsideScreen: await isInsideScreen(page, dialog),
    areChoicesInsideDialog: await isEachInside(matchingChoices, dialog),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    choiceLineCounts: [...new Set(choiceLineCounts)],
    fieldLineCount: await countTextLines(field),
  };
}
