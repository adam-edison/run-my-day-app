import type { Page } from '@playwright/test';

import {
  countTextLines,
  hasNoOverlaps,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { ChoiceDialogLayout } from './settings-defaults.domain';

export async function readChoiceDialogLayout(
  page: Page,
  title: string
): Promise<ChoiceDialogLayout> {
  const dialog = page.getByRole('dialog', { name: title });
  const parts = dialog.getByRole('radio').or(dialog.getByRole('button', { name: 'Cancel' }));
  const boxes = await Promise.all((await parts.all()).map(part => part.boundingBox()));
  const lineCounts = await Promise.all((await dialog.getByRole('radio').all()).map(countTextLines));

  return {
    isDialogInsideScreen: await isInsideScreen(page, dialog),
    arePartsInsideDialog: await isEachInside(parts, dialog),
    arePartsApart: hasNoOverlaps(boxes),
    isEachChoiceOnOneLine: lineCounts.every(count => count === 1),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}
