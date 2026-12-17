import type { Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { DeleteDialogLayout } from './layout.domain';

export async function chooseCanceled(page: Page, from: string): Promise<void> {
  await page.getByRole('button', { name: `Status, ${from}` }).click();
  await page.getByRole('menuitem', { name: 'Canceled' }).click();
}

export async function readCancelDialogLayout(page: Page): Promise<DeleteDialogLayout> {
  const dialog = page.getByRole('dialog', { name: 'Cancel this recurring task?' });
  const parts = [
    dialog.getByText('Cancel this recurring task?', { exact: true }),
    dialog.getByText('The task will not come back while it is Canceled.', { exact: true }),
    dialog.getByRole('button', { name: 'Cancel task', exact: true }),
    dialog.getByRole('button', { name: 'Keep task', exact: true }),
  ];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const dialogBox = await dialog.boundingBox();

  return {
    isDialogInsideScreen:
      (await isInsideScreen(page, dialog)) && (await isPageInsideScreenWidth(page)),
    arePartsInsideDialog: boxes.every(box => isBoxWithin(box, dialogBox)),
    arePartsApart: hasNoOverlaps(boxes),
  };
}
